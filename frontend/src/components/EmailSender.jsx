// src/components/EmailSender.jsx
// Email sending component for sending emails to specific people
import { useState } from 'react';
import { emailAPI } from '../api/client';
import { useToast } from '../context/ToastContext';
import Modal from './Modal';

export default function EmailSender({ 
  isOpen, 
  onClose, 
  alumni = null, 
  alumniList = null,
  defaultEmail = '' 
}) {
  const { addToast } = useToast();
  const [sending, setSending] = useState(false);
  const [formData, setFormData] = useState({
    to_email: defaultEmail || (alumni?.email) || '',
    subject: '',
    body: '',
    cc_emails: '',
    bcc_emails: ''
  });

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.to_email || !formData.subject || !formData.body) {
      addToast('Please fill in all required fields');
      return;
    }

    setSending(true);
    
    try {
      let response;
      
      if (alumni) {
        // Send to specific alumni
        response = await emailAPI.sendToAlumni({
          alumni_id: alumni.id,
          subject: formData.subject,
          body: formData.body,
          cc_emails: formData.cc_emails ? formData.cc_emails.split(',').map(e => e.trim()) : null,
          bcc_emails: formData.bcc_emails ? formData.bcc_emails.split(',').map(e => e.trim()) : null
        });
      } else if (alumniList) {
        // Send to multiple alumni
        response = await emailAPI.sendBulk({
          alumni_ids: alumniList.map(a => a.id),
          subject: formData.subject,
          body: formData.body,
          cc_emails: formData.cc_emails ? formData.cc_emails.split(',').map(e => e.trim()) : null,
          bcc_emails: formData.bcc_emails ? formData.bcc_emails.split(',').map(e => e.trim()) : null
        });
      } else {
        // Send custom email
        response = await emailAPI.sendCustom({
          to_email: formData.to_email,
          subject: formData.subject,
          body: formData.body,
          cc_emails: formData.cc_emails ? formData.cc_emails.split(',').map(e => e.trim()) : null,
          bcc_emails: formData.bcc_emails ? formData.bcc_emails.split(',').map(e => e.trim()) : null
        });
      }

      if (response.data) {
        addToast('Email sent successfully!');
        onClose();
        // Reset form
        setFormData({
          to_email: defaultEmail || (alumni?.email) || '',
          subject: '',
          body: '',
          cc_emails: '',
          bcc_emails: ''
        });
      }
    } catch (error) {
      addToast(error.response?.data?.error || 'Failed to send email');
    } finally {
      setSending(false);
    }
  };

  const getTitle = () => {
    if (alumni) return `Send Email to ${alumni.name}`;
    if (alumniList) return `Send Email to ${alumniList.length} Alumni`;
    return 'Send Email';
  };

  const getRecipientInfo = () => {
    if (alumni) return `${alumni.name} (${alumni.email})`;
    if (alumniList) return `${alumniList.length} selected alumni`;
    return 'Custom recipient';
  };

  return (
    <Modal
      title={getTitle()}
      isOpen={isOpen}
      onClose={onClose}
      width="600px"
    >
      <div style={{ marginBottom: '20px' }}>
        <p style={{ color: '#666', margin: 0 }}>
          <strong>Recipient:</strong> {getRecipientInfo()}
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '4px', fontWeight: 600 }}>
            To Email {!alumni && !alumniList && '*'}
          </label>
          <input
            type="email"
            value={formData.to_email}
            onChange={(e) => handleInputChange('to_email', e.target.value)}
            placeholder="recipient@example.com"
            disabled={!!alumni || !!alumniList}
            required={!alumni && !alumniList}
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '14px'
            }}
          />
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '4px', fontWeight: 600 }}>
            Subject *
          </label>
          <input
            type="text"
            value={formData.subject}
            onChange={(e) => handleInputChange('subject', e.target.value)}
            placeholder="Email subject"
            required
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '14px'
            }}
          />
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '4px', fontWeight: 600 }}>
            Message *
          </label>
          <textarea
            value={formData.body}
            onChange={(e) => handleInputChange('body', e.target.value)}
            placeholder="Type your message here..."
            required
            rows={6}
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '14px',
              resize: 'vertical'
            }}
          />
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '4px', fontWeight: 600 }}>
            CC Emails (optional)
          </label>
          <input
            type="text"
            value={formData.cc_emails}
            onChange={(e) => handleInputChange('cc_emails', e.target.value)}
            placeholder="cc1@example.com, cc2@example.com"
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '14px'
            }}
          />
          <small style={{ color: '#666' }}>
            Separate multiple emails with commas
          </small>
        </div>

        <div style={{ marginBottom: '24px' }}>
          <label style={{ display: 'block', marginBottom: '4px', fontWeight: 600 }}>
            BCC Emails (optional)
          </label>
          <input
            type="text"
            value={formData.bcc_emails}
            onChange={(e) => handleInputChange('bcc_emails', e.target.value)}
            placeholder="bcc1@example.com, bcc2@example.com"
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '14px'
            }}
          />
          <small style={{ color: '#666' }}>
            Separate multiple emails with commas
          </small>
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            style={{
              padding: '8px 16px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              background: '#fff',
              cursor: sending ? 'not-allowed' : 'pointer'
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={sending}
            style={{
              padding: '8px 16px',
              border: 'none',
              borderRadius: '4px',
              background: '#007bff',
              color: '#fff',
              cursor: sending ? 'not-allowed' : 'pointer',
              opacity: sending ? 0.7 : 1
            }}
          >
            {sending ? 'Sending...' : 'Send Email'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
