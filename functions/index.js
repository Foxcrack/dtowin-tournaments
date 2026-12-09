const { setGlobalOptions } = require("firebase-functions");
const { onRequest, onCall } = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");
const fetch = require("node-fetch");

setGlobalOptions({ maxInstances: 10 });

admin.initializeApp();
const db = admin.firestore();

function applyCors(request, response) {
  response.set("Access-Control-Allow-Origin", "*");
  response.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  response.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (request.method === "OPTIONS") {
    response.status(204).send("");
    return true;
  }
  return false;
}

exports.helloWorld = onRequest((request, response) => {
  logger.info("Healthcheck ping", { structuredData: true });
  response.json({ ok: true, service: "dtowin-tournaments-functions" });
});

/**
 * Agrega un participante al torneo vinculado en Challonge (server-side, sin problemas de CORS).
 */
exports.addChallongeParticipant = onRequest(async (request, response) => {
  if (applyCors(request, response)) return;
  if (request.method !== "POST") {
    return response.status(405).json({ success: false, error: "Method Not Allowed" });
  }

  try {
    const { torneoId, gameUsername } = request.body || {};

    if (!torneoId || !gameUsername) {
      return response.status(400).json({
        success: false,
        error: "torneoId y gameUsername son requeridos",
      });
    }

    const torneoDoc = await db.collection("torneos").doc(torneoId).get();
    if (!torneoDoc.exists) {
      return response.status(404).json({ success: false, error: "Torneo no encontrado" });
    }

    const torneoData = torneoDoc.data();
    if (!torneoData.challonge?.slug || !torneoData.challonge?.apiKey) {
      return response.status(400).json({
        success: false,
        error: "Torneo no vinculado con Challonge o sin API Key",
      });
    }

    const { slug, apiKey } = torneoData.challonge;
    const url = `https://api.challonge.com/v1/tournaments/${slug}/participants.json`;
    const params = new URLSearchParams({
      api_key: apiKey,
      "participant[name]": gameUsername,
    });

    const apiResponse = await fetch(url, {
      method: "POST",
      body: params,
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });

    if (!apiResponse.ok) {
      const errorText = await apiResponse.text();
      logger.warn(`Error en Challonge API al agregar participante: ${errorText}`, { torneoId });
      return response.json({
        success: false,
        warning: "No se pudo agregar a Challonge, pero el check-in se completó",
      });
    }

    const data = await apiResponse.json();
    logger.info(`Participante agregado a Challonge: ${gameUsername}`, { torneoId });
    return response.json({
      success: true,
      message: `Participante ${gameUsername} agregado a Challonge`,
      data,
    });
  } catch (error) {
    logger.error("Error en addChallongeParticipant:", error);
    return response.status(500).json({
      success: false,
      warning: "Error de sincronización con Challonge",
    });
  }
});

/**
 * Remueve un participante del torneo vinculado en Challonge (server-side).
 */
exports.removeChallongeParticipant = onRequest(async (request, response) => {
  if (applyCors(request, response)) return;
  if (request.method !== "POST") {
    return response.status(405).json({ success: false, error: "Method Not Allowed" });
  }

  try {
    const { torneoId, gameUsername } = request.body || {};

    if (!torneoId || !gameUsername) {
      return response.status(400).json({
        success: false,
        error: "torneoId y gameUsername son requeridos",
      });
    }

    const torneoDoc = await db.collection("torneos").doc(torneoId).get();
    if (!torneoDoc.exists) {
      return response.status(404).json({ success: false, error: "Torneo no encontrado" });
    }

    const torneoData = torneoDoc.data();
    if (!torneoData.challonge?.slug || !torneoData.challonge?.apiKey) {
      return response.json({
        success: false,
        warning: "Torneo no vinculado con Challonge",
      });
    }

    const { slug, apiKey } = torneoData.challonge;
    const participantsUrl = `https://api.challonge.com/v1/tournaments/${slug}/participants.json?api_key=${encodeURIComponent(apiKey)}`;
    const participantsResponse = await fetch(participantsUrl);

    if (!participantsResponse.ok) {
      logger.warn("No se pudo obtener lista de participantes de Challonge", { torneoId });
      return response.json({ success: false, warning: "No se pudo consultar Challonge" });
    }

    const participants = await participantsResponse.json();
    const match = participants.find(
      (p) => p.participant?.name?.toLowerCase() === gameUsername.toLowerCase(),
    );

    if (!match) {
      return response.json({
        success: true,
        message: "Participante no encontrado en Challonge (ya removido)",
      });
    }

    const participantId = match.participant.id;
    const deleteUrl = `https://api.challonge.com/v1/tournaments/${slug}/participants/${participantId}.json`;
    const deleteResponse = await fetch(deleteUrl, {
      method: "DELETE",
      body: new URLSearchParams({ api_key: apiKey }),
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });

    if (!deleteResponse.ok) {
      const errorText = await deleteResponse.text();
      logger.warn(`Error removiendo participante de Challonge: ${errorText}`, { torneoId });
      return response.json({ success: false, warning: "No se pudo remover de Challonge" });
    }

    logger.info(`Participante removido de Challonge: ${gameUsername}`, { torneoId });
    return response.json({
      success: true,
      message: `Participante ${gameUsername} removido de Challonge`,
    });
  } catch (error) {
    logger.error("Error en removeChallongeParticipant:", error);
    return response.status(500).json({
      success: false,
      warning: "Error de sincronización con Challonge",
    });
  }
});

/**
 * Intercambia código OAuth de Discord por perfil del usuario (alternativa Firebase a Netlify Function).
 */
exports.exchangeDiscordCode = onRequest(async (request, response) => {
  if (applyCors(request, response)) return;
  if (request.method !== "POST") {
    return response.status(405).json({ success: false, error: "Method Not Allowed" });
  }

  try {
    const { code, redirectUri } = request.body || {};

    if (!code) {
      return response.status(400).json({
        success: false,
        error: "Código de autorización requerido",
      });
    }

    const clientId = process.env.DISCORD_CLIENT_ID;
    const clientSecret = process.env.DISCORD_CLIENT_SECRET;
    const resolvedRedirectUri =
      redirectUri ||
      process.env.DISCORD_REDIRECT_URI ||
      "https://dtowin-tournaments.netlify.app/discord-callback";

    if (!clientId || !clientSecret) {
      logger.error("Credenciales de Discord no configuradas");
      return response.status(500).json({
        success: false,
        error: "Configuración del servidor incompleta",
      });
    }

    const tokenParams = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: resolvedRedirectUri,
    });

    const tokenResponse = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      body: tokenParams,
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text();
      logger.error("Error al intercambiar código Discord:", errorData);
      return response.status(400).json({
        success: false,
        error: "Error al intercambiar código de autorización",
      });
    }

    const tokenData = await tokenResponse.json();
    const userResponse = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userResponse.ok) {
      return response.status(400).json({
        success: false,
        error: "Error al obtener información del usuario de Discord",
      });
    }

    const discordUser = await userResponse.json();
    return response.json({
      success: true,
      id: discordUser.id,
      username: discordUser.username,
      avatar: discordUser.avatar,
      discriminator: discordUser.discriminator,
    });
  } catch (error) {
    logger.error("Error en exchangeDiscordCode:", error);
    return response.status(500).json({
      success: false,
      error: "Error interno del servidor",
    });
  }
});

/**
 * Callable v2 para sincronizar resultados finales de un torneo de Challonge con Firestore.
 * Incluye protección contra doble sincronización.
 */
exports.syncChallongeTournament = onCall({ cors: true }, async (request) => {
  const { torneoId } = request.data || {};
  if (!torneoId) {
    return { success: false, error: "Falta el ID del torneo" };
  }

  try {
    const torneoRef = db.collection("torneos").doc(torneoId);
    const torneoDoc = await torneoRef.get();

    if (!torneoDoc.exists) {
      return { success: false, error: "El torneo no existe" };
    }

    const torneoData = torneoDoc.data();
    if (torneoData.resultadosSincronizados) {
      return { success: false, error: "Este torneo ya fue sincronizado previamente" };
    }

    if (!torneoData.challonge?.slug || !torneoData.challonge?.apiKey) {
      return { success: false, error: "Torneo no vinculado con Challonge o falta API Key" };
    }

    const { slug, apiKey } = torneoData.challonge;
    const url = `https://api.challonge.com/v1/tournaments/${slug}/participants.json?api_key=${encodeURIComponent(apiKey)}`;
    const challongeResponse = await fetch(url);

    if (!challongeResponse.ok) {
      return { success: false, error: "Fallo al contactar la API de Challonge" };
    }

    const participantsData = await challongeResponse.json();
    const inscripcionesRef = torneoRef.collection("inscripciones");
    const inscripcionesSnap = await inscripcionesRef.where("estado", "==", "inscrito").get();

    const firebaseInscritos = {};
    inscripcionesSnap.forEach((docSnap) => {
      const data = docSnap.data();
      if (data.gameUsername) {
        firebaseInscritos[data.gameUsername.toLowerCase()] = { id: docSnap.id, ...data };
      }
    });

    const puntosConfig = torneoData.puntosPosicion || null;
    const batch = db.batch();
    let processedCount = 0;

    for (const entry of participantsData) {
      const participant = entry.participant;
      const name = participant?.name ? participant.name.toLowerCase() : "";
      const finalRank = participant?.final_rank;
      if (!finalRank) continue;

      const fbUser = firebaseInscritos[name];
      if (!fbUser) continue;

      let puntosAsignados = puntosConfig ? 0 : 10;
      let victoriasSumadas = 0;

      if (finalRank === 1) {
        puntosAsignados = puntosConfig ? parseInt(puntosConfig["1"], 10) || 0 : 100;
        victoriasSumadas = 1;
      } else if (finalRank === 2) {
        puntosAsignados = puntosConfig ? parseInt(puntosConfig["2"], 10) || 0 : 75;
      } else if (finalRank === 3) {
        puntosAsignados = puntosConfig ? parseInt(puntosConfig["3"], 10) || 0 : 50;
      }

      batch.update(inscripcionesRef.doc(fbUser.id), {
        posicion: finalRank,
        puntos: puntosAsignados,
        challongeSync: true,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      // Resolver el documento real del usuario (compatible con IDs autogenerados legacy)
      const existingUserQuery = await db
        .collection("usuarios")
        .where("uid", "==", fbUser.id)
        .limit(1)
        .get();
      const userDocRef = !existingUserQuery.empty
        ? existingUserQuery.docs[0].ref
        : db.collection("usuarios").doc(fbUser.id);

      batch.set(
        userDocRef,
        {
          uid: fbUser.id,
          puntos: admin.firestore.FieldValue.increment(puntosAsignados),
          victorias: admin.firestore.FieldValue.increment(victoriasSumadas),
          torneosJugados: admin.firestore.FieldValue.arrayUnion(torneoId),
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true },
      );

      processedCount++;
    }

    batch.update(torneoRef, {
      resultadosSincronizados: true,
      fechaSincronizacion: admin.firestore.FieldValue.serverTimestamp(),
    });

    await batch.commit();
    return { success: true, procesados: processedCount };
  } catch (error) {
    logger.error("Error sincronizando Challonge:", error);
    return { success: false, error: error.message };
  }
});
