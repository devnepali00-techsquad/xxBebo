import { Facebook, Github, Youtube } from 'lucide-react';
import { SocialPlatform } from '../data/portfolio';

interface SocialIconProps {
  platform: SocialPlatform;
  className?: string;
}

export function SocialIcon({ platform, className = 'w-5 h-5' }: SocialIconProps) {
  switch (platform) {
    case 'facebook':
      return <Facebook className={className} />;
    case 'youtube':
      return <Youtube className={className} />;
    case 'github':
      return <Github className={className} />;
  }
}
