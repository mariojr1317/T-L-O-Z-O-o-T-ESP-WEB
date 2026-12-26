# Ocarina Web — base independiente

Proyecto para construir una versión web de una implementación independiente de Nintendo 64, editable directamente desde GitHub.

> **Estado actual:** esta primera base permite cargar una ROM desde el dispositivo del usuario, normalizar sus tres órdenes de bytes habituales e inspeccionar su cabecera. Todavía **no emula ni ejecuta el juego**.

## Principios del proyecto

- No utiliza OoT Decompiled, Ship of Harkinian ni código de esos proyectos.
- No incluye una ROM dentro del sitio web ni la sube a ningún servidor.
- El usuario selecciona su propio archivo localmente en el navegador.
- El código, los recursos originales y las pruebas se pueden editar desde la interfaz web de GitHub.
- Cada cambio enviado a \`main\` ejecuta pruebas y prepara la página para GitHub Pages.

## Probar en local

No hace falta instalar dependencias:

\`\`\`bash
npm test
npm run build
\`\`\`

Para abrir la página con un servidor estático, publica el contenido de \`dist/\` o usa GitHub Pages.

## Activar GitHub Pages

1. Abre **Settings → Pages** en este repositorio.
2. En **Build and deployment**, elige **GitHub Actions**.
3. Envía un cambio a \`main\` o ejecuta el workflow manualmente desde **Actions**.
4. La URL publicada aparecerá en el resumen del workflow.

## Editar archivos desde GitHub

Abre cualquier archivo de texto, pulsa el lápiz (**Edit this file**), realiza los cambios y guarda con **Commit changes**. Para agregar archivos, entra en **Add file → Create new file** y escribe la ruta, por ejemplo \`src/rom/rom-loader.js\`.

## Estructura

- \`index.html\`: interfaz web.
- \`styles.css\`: estilos.
- \`src/main.js\`: interacción de la página.
- \`src/rom/rom-loader.js\`: lectura y normalización de cabeceras N64.
- \`src/core/architecture.md\`: límites y diseño previsto del núcleo de emulación.
- \`tests/\`: pruebas automáticas.
- \`scripts/build-site.mjs\`: prepara los archivos estáticos para Pages.
- \`.github/workflows/pages.yml\`: pruebas y despliegue.

## Próximas etapas técnicas

1. Definir y probar memoria, CPU MIPS R4300i y bus de cartucho.
2. Implementar RSP y RDP por separado, con pruebas de instrucciones y renderizado.
3. Añadir audio, mandos y sincronización de fotogramas.
4. Conectar el núcleo al lienzo WebGL 2 y comprobar compatibilidad con ROMs propias del usuario.

No se debe presentar el proyecto como un port jugable hasta que exista un núcleo N64 funcional y supere pruebas reales.
