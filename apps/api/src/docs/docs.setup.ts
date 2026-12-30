import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

export function buildDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Night-shift handover')
    .setDescription(
      'Turns the night logs of one hotel into a short handover for the morning manager. Every item points to its original text in `sources`.',
    )
    .setVersion('1.0')
    .build();
  return SwaggerModule.createDocument(app, config);
}

export function setupDocs(app: INestApplication): void {
  SwaggerModule.setup('doc', app, () => buildDocument(app), {
    jsonDocumentUrl: 'doc/openapi.json',
    raw: ['json'],
    customSiteTitle: 'Night-shift handover API',
  });
}
