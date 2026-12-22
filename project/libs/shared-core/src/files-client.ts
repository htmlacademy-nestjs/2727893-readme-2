import {
  BadGatewayException,
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class FileMetadataClient {
  constructor(private readonly config: ConfigService) {}

  async validateImage(id: string, maximumBytes: number): Promise<void> {
    const base =
      this.config.get<string>('FILE_STORAGE_URL') ?? 'http://127.0.0.1:3002';
    let response: Response;
    try {
      response = await fetch(`${base}/api/files/${encodeURIComponent(id)}`, {
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      throw new BadGatewayException('File service is unavailable');
    }
    if (response.status === 404)
      throw new BadRequestException('Image file does not exist');
    if (!response.ok)
      throw new BadGatewayException('File service request failed');
    const metadata = (await response.json()) as {
      mimeType: string;
      size: number;
    };
    if (
      !['image/jpeg', 'image/png'].includes(metadata.mimeType) ||
      metadata.size > maximumBytes
    ) {
      throw new BadRequestException('Image type or size is not allowed');
    }
  }
}
