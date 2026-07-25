# Nexo · Agente corporativo de conocimiento

Nexo es un agente de IA para colaboradores que responde preguntas usando documentos internos de la organización como fuente de verdad. Permite cargar archivos, clasificarlos por área y consultar sus contenidos en una interfaz conversacional. Cada respuesta muestra los documentos y secciones recuperados.

![Interfaz local de Nexo](docs/demo/nexo-local.svg)

## Qué resuelve

- Procesa PDF, Word (`.docx`), Excel (`.xlsx`, `.xls`), PowerPoint (`.pptx`), Markdown, CSV, JSON y HTML.
- Extrae texto en el servidor, lo divide en fragmentos y recupera los pasajes más relevantes para cada pregunta.
- Usa DeepSeek mediante una llamada server-side compatible con `/chat/completions`; la clave nunca llega al navegador.
- Guarda documentos, fragmentos e historial de conversaciones en MariaDB/MySQL. Si se configura `STORAGE_MODE=memory`, funciona como demo local sin base de datos.
- Incluye categorías para Recursos Humanos, Finanzas, Operaciones, Legal y Compliance, Estrategia, Investigación y Desarrollo, Marketing y Comercial, Datos y Sistemas, Calidad y Comunicación Interna.
- Incluye `/api/health`, validación de extensiones, límite de tamaño y fallback extractivo cuando no se configura la API.

## Arquitectura

```text
Navegador (Next.js)
       │
       ├── POST /api/documents ── extracción por formato ── fragmentos ── MySQL/Memoria
       │
       └── POST /api/chat ── recuperación léxica ── contexto ── DeepSeek ── respuesta + fuentes
```

La recuperación está desacoplada del proveedor de IA: `lib/retrieval.ts` busca fragmentos y `lib/deepseek.ts` solo recibe la pregunta, el historial reciente y las fuentes seleccionadas. Esto permite reemplazar el mecanismo por embeddings en el futuro sin cambiar la interfaz.

## Requisitos

- Node.js 20 o superior.
- npm.
- MariaDB/MySQL opcional para persistencia.
- Una API key de DeepSeek para respuestas generativas.

## Ejecución local

1. Instala dependencias:

   ```bash
   npm install
   ```

2. Copia `.env.example` a `.env.local` y completa las variables. Para una prueba rápida sin MySQL, usa `STORAGE_MODE=memory`.

   ```bash
   cp .env.example .env.local
   ```

3. Si usarás MariaDB/MySQL, inicializa una base nueva y sus tablas:

   ```bash
   npm run db:init
   ```

   El script ejecuta `CREATE DATABASE IF NOT EXISTS` y solo crea las tablas del proyecto; nunca elimina datos.

4. Arranca el proyecto:

   ```bash
   npm run dev
   ```

   Abre [http://localhost:3000](http://localhost:3000), carga `data/demo/guia-colaborador.md` o `data/demo/faq.csv` y prueba preguntas como:

   - ¿Cuántos días de vacaciones tiene un colaborador?
   - ¿Cómo solicito un reembolso?
   - ¿Qué hago ante una exposición de credenciales?

### Base de conocimiento completa

La base ampliada está en [`data/knowledge-base/`](data/knowledge-base/) y empaquetada para descargar en [`data/nexo-base-conocimiento.zip`](data/nexo-base-conocimiento.zip). Contiene 11 documentos coherentes en los ocho formatos del desafío y cubre todas las áreas organizacionales solicitadas.

Con el servidor local levantado puedes cargarla completa con:

```bash
npm run knowledge:seed
```

Si necesitas regenerar los archivos binarios o el ZIP:

```bash
npm run knowledge:generate
npm run knowledge:package
```

## Variables de entorno

| Variable | Uso |
| --- | --- |
| `STORAGE_MODE` | `mysql` para persistencia o `memory` para una demo rápida. |
| `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USER`, `DATABASE_PASSWORD` | Conexión a MariaDB/MySQL. |
| `DEEPSEEK_API_KEY` | Secreto server-side de DeepSeek. No usar prefijo `NEXT_PUBLIC_`. |
| `DEEPSEEK_BASE_URL` | Por defecto `https://api.deepseek.com`. |
| `DEEPSEEK_MODEL` | Por defecto `deepseek-v4-pro`, configurable por entorno. |
| `MAX_UPLOAD_MB` | Límite por archivo, 10 MB por defecto. |

## Pruebas y verificación

```bash
npm run test:parser
npm run build
```

También puedes comprobar el estado del servicio en `/api/health`. La respuesta indica si está conectado a MySQL, funcionando en memoria-fallback y si DeepSeek está configurado.

## Despliegue

El proyecto está preparado para plataformas Node.js como Vercel, Render o Railway: usa `npm run build` como build command y `npm run start` como start command. Configura las variables de entorno en la plataforma y usa una instancia MariaDB/MySQL accesible desde ella.

Por instrucción del encargo, no se utilizó OCI. La imagen de arriba documenta la interfaz ejecutándose en local; para la entrega en línea, publícala en una plataforma Node.js y reemplaza esa imagen por una captura o video de la URL pública.

## Estructura principal

```text
app/                 Interfaz y rutas API de Next.js
lib/parser.ts        Extracción de los formatos soportados y chunking
lib/retrieval.ts     Recuperación de fragmentos relevantes
lib/deepseek.ts      Integración server-side con DeepSeek
lib/repository.ts    Persistencia MySQL y fallback en memoria
sql/schema.sql       Esquema de la base nueva
data/demo/           Documentos de ejemplo
```

## Consideraciones de seguridad

- Las credenciales y la API key se leen desde variables de entorno y están excluidas por `.gitignore`.
- La carga acepta únicamente extensiones declaradas y limita el tamaño antes de procesar.
- El HTML se convierte a texto y no se renderiza como HTML en la interfaz.
- El prompt impone respuestas basadas en contexto y declara cuando no existe evidencia suficiente. Para producción conviene añadir autenticación corporativa, antivirus y control de acceso por documento.
- `xlsx` mantiene un aviso de seguridad conocido sin versión corregida publicada en npm; el proyecto limita tamaño y formatos, pero en producción conviene aislar el procesamiento de planillas no confiables.
