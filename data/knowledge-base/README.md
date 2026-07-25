# Base de conocimiento demo · Nexo Digital

Esta carpeta contiene una base de conocimiento corporativa ficticia, coherente y lista para cargar en Nexo. Nexo Digital es una empresa SaaS B2B que ofrece una plataforma de automatización para equipos de atención al cliente.

## Archivos

| Archivo | Área | Formato |
| --- | --- | --- |
| `00-indice-general.md` | General | Markdown |
| `01-politicas-rh.docx` | Recursos Humanos | Word |
| `02-politica-gastos.xlsx` | Finanzas y Contabilidad | Excel |
| `03-operaciones-incidentes.pdf` | Operaciones | PDF |
| `04-roadmap-estrategico.pptx` | Estrategia | PowerPoint |
| `05-privacidad-y-terminos.html` | Legal y Compliance | HTML |
| `06-planes-y-precios.csv` | Marketing y Comercial | CSV |
| `07-datos-y-api.json` | Datos y Sistemas | JSON |
| `08-investigacion-mercado.md` | Investigación y Desarrollo | Markdown |
| `09-calidad-y-auditoria.md` | Calidad | Markdown |
| `10-comunicacion-interna.md` | Comunicación Interna | Markdown |

## Cómo probarla

1. Arranca Nexo con `npm run dev`.
2. Carga los archivos desde la interfaz, seleccionando la categoría correspondiente.
3. Haz preguntas cruzadas, por ejemplo: “¿Qué plan permite 50.000 eventos al mes y cuánto cuesta?”, “¿Qué hago ante un incidente P1?”, “¿Cuántos días de vacaciones tengo?”, “¿Qué derechos tiene un cliente sobre sus datos?” o “¿Cuál es el objetivo estratégico de 2026?”.

También puedes regenerar los binarios con `npm run knowledge:generate` y cargar toda la carpeta con `npm run knowledge:seed` cuando el servidor local esté levantado.

Toda la información es ficticia y solo sirve para demostrar el agente.
