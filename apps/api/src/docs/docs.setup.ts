import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';

const require = createRequire(import.meta.url);

// Listed one by one, because Vercel only ships files that it finds by name in the code.
const [PAGE_STYLE] = [
  require.resolve('swagger-ui-dist/swagger-ui.css'),
  require.resolve('swagger-ui-dist/swagger-ui-bundle.js'),
  require.resolve('swagger-ui-dist/swagger-ui-standalone-preset.js'),
  require.resolve('swagger-ui-dist/favicon-32x32.png'),
  require.resolve('swagger-ui-dist/favicon-16x16.png'),
];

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
    customSwaggerUiPath: dirname(PAGE_STYLE),
  });
}
