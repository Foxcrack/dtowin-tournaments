import type { Timestamp } from 'firebase/firestore';

export interface Banner {
  id: string;
  nombre: string;
  descripcion?: string;
  url?: string;
  orden: number;
  visible: boolean;
  imageUrl?: string | null;
  imageData?: string | null;
  clicks?: number;
  createdBy?: string;
  createdAt?: Timestamp | Date | null;
  updatedBy?: string;
  updatedAt?: Timestamp | Date | null;
}
