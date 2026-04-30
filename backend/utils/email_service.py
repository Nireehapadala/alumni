"""
utils/email_service.py - Email sending functionality for verification
"""
from flask import current_app
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.base import MIMEBase
from email import encoders
import os

class EmailService:
    def __init__(self):
        self.smtp_server = current_app.config.get('SMTP_SERVER', 'smtp.gmail.com')
        self.smtp_port = current_app.config.get('SMTP_PORT', 587)
        self.smtp_username = current_app.config.get('SMTP_USERNAME')
        self.smtp_password = current_app.config.get('SMTP_PASSWORD')
        self.from_email = current_app.config.get('FROM_EMAIL', self.smtp_username)
    
    def send_verification_email(self, alumni_name, alumni_email, token):
        """Send verification email to alumni"""
        try:
            # Create verification link
            verification_link = f"http://localhost:3000/verify/{token}"
            
            # Create email message
            msg = MIMEMultipart()
            msg['From'] = self.from_email
            msg['To'] = alumni_email
            msg['Subject'] = 'Alumni Verification - University Engagement System'
            
            # Email body
            body = f"""
Dear {alumni_name},

Thank you for your interest in connecting with our university! We're excited to have you as part of our alumni engagement program.

Please verify your identity by clicking the link below:
{verification_link}

This verification link will expire in 7 days.

Once verified, you can:
- Share your availability for guest lectures
- Indicate your preferred topics
- Choose your preferred mode of engagement
- Help inspire current students

If you didn't request this verification, please ignore this email.

Best regards,
University Alumni Engagement Team
"""
            
            msg.attach(MIMEText(body, 'plain'))
            
            # Send email
            if self.smtp_username and self.smtp_password:
                server = smtplib.SMTP(self.smtp_server, self.smtp_port)
                server.starttls()
                server.login(self.smtp_username, self.smtp_password)
                text = msg.as_string()
                server.sendmail(self.from_email, alumni_email, text)
                server.quit()
                return True
            else:
                # For development/demo - log the email instead of sending
                current_app.logger.info(f"EMAIL WOULD BE SENT TO: {alumni_email}")
                current_app.logger.info(f"VERIFICATION LINK: {verification_link}")
                current_app.logger.info(f"EMAIL BODY:\n{body}")
                return True
                
        except Exception as e:
            current_app.logger.error(f"Failed to send email to {alumni_email}: {str(e)}")
            return False
    
    def send_custom_email(self, to_email, subject, body, cc_emails=None, bcc_emails=None):
        """Send a custom email to specific person(s)"""
        try:
            msg = MIMEMultipart()
            msg['From'] = self.from_email
            msg['To'] = to_email
            msg['Subject'] = subject
            
            # Add CC and BCC if provided
            if cc_emails:
                if isinstance(cc_emails, list):
                    msg['Cc'] = ', '.join(cc_emails)
                else:
                    msg['Cc'] = cc_emails
            
            msg.attach(MIMEText(body, 'plain'))
            
            # Prepare recipient list
            recipients = [to_email]
            if cc_emails:
                if isinstance(cc_emails, list):
                    recipients.extend(cc_emails)
                else:
                    recipients.append(cc_emails)
            if bcc_emails:
                if isinstance(bcc_emails, list):
                    recipients.extend(bcc_emails)
                else:
                    recipients.append(bcc_emails)
            
            if self.smtp_username and self.smtp_password:
                server = smtplib.SMTP(self.smtp_server, self.smtp_port)
                server.starttls()
                server.login(self.smtp_username, self.smtp_password)
                text = msg.as_string()
                server.sendmail(self.from_email, recipients, text)
                server.quit()
                return True
            else:
                # For development/demo - log the email instead of sending
                current_app.logger.info(f"CUSTOM EMAIL - TO: {to_email}")
                if cc_emails:
                    current_app.logger.info(f"CUSTOM EMAIL - CC: {cc_emails}")
                if bcc_emails:
                    current_app.logger.info(f"CUSTOM EMAIL - BCC: {bcc_emails}")
                current_app.logger.info(f"CUSTOM EMAIL - SUBJECT: {subject}")
                current_app.logger.info(f"CUSTOM EMAIL - BODY: {body}")
                return True
                
        except Exception as e:
            current_app.logger.error(f"Failed to send custom email to {to_email}: {str(e)}")
            return False
    
    def send_test_email(self, to_email, subject, body):
        """Send a test email for debugging"""
        try:
            msg = MIMEMultipart()
            msg['From'] = self.from_email
            msg['To'] = to_email
            msg['Subject'] = subject
            
            msg.attach(MIMEText(body, 'plain'))
            
            if self.smtp_username and self.smtp_password:
                server = smtplib.SMTP(self.smtp_server, self.smtp_port)
                server.starttls()
                server.login(self.smtp_username, self.smtp_password)
                text = msg.as_string()
                server.sendmail(self.from_email, to_email, text)
                server.quit()
                return True
            else:
                current_app.logger.info(f"TEST EMAIL - TO: {to_email}")
                current_app.logger.info(f"TEST EMAIL - SUBJECT: {subject}")
                current_app.logger.info(f"TEST EMAIL - BODY: {body}")
                return True
                
        except Exception as e:
            current_app.logger.error(f"Failed to send test email: {str(e)}")
            return False
