import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter;
  private readonly user?: string;

  constructor(config: ConfigService) {
    const port = Number(config.get('EMAIL_PORT')) || 465;
    this.user = config.get('EMAIL_USER');
    this.transporter = nodemailer.createTransport({
      host: config.get('EMAIL_HOST'),
      port,
      secure: port === 465,
      auth: { user: this.user, pass: config.get('EMAIL_PASSWORD') },
    });
  }

  async send(to: string, subject: string, html: string): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: `"Social App" <${this.user}>`,
        to,
        subject,
        html,
      });
    } catch (error) {
      this.logger.error('Fail to send email', error);
      throw new ServiceUnavailableException(
        'Could not send the email, please try again later',
      );
    }
  }
}
