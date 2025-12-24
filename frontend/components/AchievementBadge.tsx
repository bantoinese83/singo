import React from 'react';
import { Achievement } from '../types/gamification';

interface AchievementBadgeProps {
  achievement: Achievement;
  size?: 'sm' | 'md' | 'lg';
}

export const AchievementBadge: React.FC<AchievementBadgeProps> = ({ achievement, size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-12 h-12 text-base',
    lg: 'w-16 h-16 text-xl',
  };

  const rarityColors = {
    common: 'bg-green-500/20 border-green-500/50 text-green-400',
    rare: 'bg-blue-500/20 border-blue-500/50 text-blue-400',
    epic: 'bg-purple-500/20 border-purple-500/50 text-purple-400',
    legendary: 'bg-orange-500/20 border-orange-500/50 text-orange-400',
  };

  return (
    <div
      className={`${sizeClasses[size]} ${rarityColors[achievement.rarity]} rounded-xl border-2 flex items-center justify-center font-black shadow-lg`}
      title={`${achievement.name}: ${achievement.description}`}
    >
      {achievement.icon}
    </div>
  );
};
