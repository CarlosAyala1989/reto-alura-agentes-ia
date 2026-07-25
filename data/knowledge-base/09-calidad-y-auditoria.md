# Calidad · Política, auditorías y acciones correctivas

## Política de calidad

Nexo Digital entrega cambios pequeños, revisables y observables. Todo cambio que afecte datos, autenticación, facturación o respuestas del agente debe tener revisión de código, prueba automatizada y un plan de reversión.

## Checklist antes de un release

- La historia de usuario tiene criterios de aceptación comprobables.
- Las pruebas unitarias y de integración pasan en CI.
- Se verifican permisos de lectura y escritura para cada endpoint nuevo.
- Se revisan logs sin incluir claves, contraseñas, tokens o datos personales innecesarios.
- Se prueba una carga de cada formato de archivo soportado si el parser fue modificado.
- Producto, soporte y seguridad reciben notas de la versión.
- Existe rollback documentado y una persona responsable de observar los primeros 30 minutos.

## Auditoría interna Q2 2026

La auditoría del 18 de junio de 2026 revisó 42 cambios y 18 accesos administrativos. Resultado: 39 cambios cumplieron el checklist; tres tenían evidencia incompleta. En accesos, 17 revisiones fueron oportunas y una se completó cuatro días tarde.

## Acciones correctivas

- **CAPA-026:** automatizar recordatorios de revisión de accesos; responsable: Seguridad; fecha objetivo: 15/07/2026; estado: en validación.
- **CAPA-027:** hacer obligatorio el campo de plan de rollback en el pull request; responsable: Ingeniería; fecha objetivo: 30/06/2026; estado: cerrado.
- **CAPA-028:** añadir un caso de prueba para archivos HTML con scripts; responsable: Plataforma; fecha objetivo: 05/07/2026; estado: cerrado.

## Escalamiento de defectos

Un defecto que exponga datos de clientes, permita acceso no autorizado o interrumpa la facturación se clasifica como crítico y se comunica a Seguridad y al responsable de producto dentro de una hora. Un defecto visual sin impacto operativo entra en el backlog priorizado.
