import {
  Award,
  Crown,
  Flame,
  Gem,
  Medal,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';

interface BadgeIconProps {
  name?: string;
  className?: string;
}

export function BadgeIcon({ name = 'trophy', className = 'h-5 w-5' }: BadgeIconProps) {
  switch (name.toLowerCase()) {
    case 'medal':
      return <Medal className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'award':
    case 'certificate':
      return <Award className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'flame':
    case 'fire':
      return <Flame className={className} />;
    case 'zap':
    case 'bolt':
      return <Zap className={className} />;
    case 'gem':
      return <Gem className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'trophy':
    default:
      return <Trophy className={className} />;
  }
}
