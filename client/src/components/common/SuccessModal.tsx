import { t } from '../../i18n';
import React, { useEffect } from 'react';
import './SuccessModal.css';
import { PixelSprite, SPRITES } from '../PixelSprite';
import { formatXp } from '../../lib/units';

const SuccessModal = ({ isOpen, onClose, points, message }: { isOpen: boolean; onClose: () => void; points: number; message?: string }) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="success-modal-overlay" onClick={onClose}>
      <div className="success-modal-container px-panel" onClick={(e) => e.stopPropagation()}>
        <div className="success-flag">
          <PixelSprite sprite={SPRITES.flag} scale={3} duration={900} />
        </div>

        <h2 className="success-title">{t('Gratulacje!')}</h2>
        <p className="success-message">{message || t('Ukończyłeś wyzwanie!')}</p>

        <div className="points-display">
          <span className="points-label">{t('Zdobyte XP')}</span>
          <div className="points-value">+{formatXp(points)}</div>
        </div>

        <button type="button" className="success-btn px-button px-button--primary" onClick={onClose}>
          {t('Kontynuuj')}
        </button>
      </div>
    </div>
  );
};

export default SuccessModal;
