import React from 'react';
import {
  BarChart3,
  Building2,
  Compass,
  Globe,
  Layers,
  Ruler,
  Sigma,
  Waves,
} from 'lucide-react';
import type { SubjectIconKey } from '../data/subjectCatalog';

interface SubjectBadgeIconProps {
  iconKey: SubjectIconKey;
  className?: string;
}

export const SubjectBadgeIcon: React.FC<SubjectBadgeIconProps> = ({
  iconKey,
  className = 'h-3.5 w-3.5 shrink-0',
}) => {
  switch (iconKey) {
    case 'beam':
      return <Ruler className={className} aria-hidden="true" />;
    case 'waves':
      return <Waves className={className} aria-hidden="true" />;
    case 'layers':
      return <Layers className={className} aria-hidden="true" />;
    case 'sigma':
      return <Sigma className={className} aria-hidden="true" />;
    case 'building':
      return <Building2 className={className} aria-hidden="true" />;
    case 'globe':
      return <Globe className={className} aria-hidden="true" />;
    case 'chart':
      return <BarChart3 className={className} aria-hidden="true" />;
    case 'compass':
    default:
      return <Compass className={className} aria-hidden="true" />;
  }
};
