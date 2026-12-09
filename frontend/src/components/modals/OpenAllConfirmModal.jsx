import React, { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { confirmStyles, modalStyles } from '../../styles/appStyles';
import { EXTENSION_NOT_FOUND } from '../../utils/extensionBridge';

export default function OpenAllConfirmModal({
  count,
  listLabel,
  onClose,
  onConfirm,
  hoveredButton,
  setHoveredButton,
}) {
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState(null);

  const handleConfirm = async () => {
    setOpening(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(
        err.message === EXTENSION_NOT_FOUND
          ? "Couldn't reach the X User Saver extension. Make sure it is installed and enabled (v2.2.0 or newer), then reload this page and try again."
          : err.message || "Failed to open the URLs. Please try again."
      );
      setOpening(false);
    }
  };

  return (
    <div style={confirmStyles.confirmOverlay} onClick={opening ? undefined : onClose}>
      <div style={confirmStyles.confirmDialog} onClick={(e) => e.stopPropagation()}>
        <h3 style={confirmStyles.confirmTitle}>Open all URLs?</h3>
        <p style={confirmStyles.confirmMessage}>
          This will open <strong>{count}</strong> URL{count !== 1 ? 's' : ''} from your{' '}
          <strong>{listLabel}</strong> list as tabs in a new browser window.
        </p>
        {error && (
          <p
            style={{
              backgroundColor: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#991b1b',
              padding: '0.75rem',
              borderRadius: '0.375rem',
              fontSize: '0.875rem',
              marginBottom: '1.5rem',
            }}
          >
            {error}
          </p>
        )}
        <div style={confirmStyles.confirmActions}>
          <button
            onClick={onClose}
            style={{
              ...modalStyles.cancelButton,
              ...(hoveredButton === 'cancel-open-all' ? modalStyles.cancelButtonHover : {}),
            }}
            onMouseEnter={() => setHoveredButton('cancel-open-all')}
            onMouseLeave={() => setHoveredButton(null)}
            disabled={opening}
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            style={{
              ...modalStyles.saveButton,
              ...(hoveredButton === 'confirm-open-all' && !opening
                ? modalStyles.saveButtonHover
                : {}),
              ...(opening ? modalStyles.buttonDisabled : {}),
            }}
            onMouseEnter={() => setHoveredButton('confirm-open-all')}
            onMouseLeave={() => setHoveredButton(null)}
            disabled={opening}
          >
            <ExternalLink size={20} />
            {opening ? 'Opening...' : `Open ${count} URL${count !== 1 ? 's' : ''}`}
          </button>
        </div>
      </div>
    </div>
  );
}
