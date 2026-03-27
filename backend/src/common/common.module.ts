import { Module, Global } from '@nestjs/common';
import { MinioService } from './services/minio.service';
import { EmailService } from './services/email.service';

@Global()
@Module({
  providers: [MinioService, EmailService],
  exports: [MinioService, EmailService],
})
export class CommonModule {}
