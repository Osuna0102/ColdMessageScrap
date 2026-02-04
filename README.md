# ColdMessages - Búsqueda Automatizada de Negocios Locales

🚀 Plataforma para encontrar negocios locales trending que necesitan presencia digital y enviarles ofertas personalizadas.

## ✨ Características Principales

- **🔍 Búsqueda Inteligente**: Encuentra negocios locales pequeños, recién creados o con mala presencia digital
- **🤖 Análisis con IA (LM Studio + QWEN)**: Evalúa automáticamente la calidad de sitios web
- **📊 Exportación a CSV**: Descarga todos los resultados para análisis en Excel
- **📧 Contacto Directo**: Extrae emails, teléfonos y WhatsApp automáticamente
- **🎯 Multi-categoría**: Busca en 60+ categorías de negocios simultáneamente

## 🚀 Quick Start

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
copy .env.example .env
# Editar .env con tu Google Search API key

# 3. Iniciar el servidor Next.js
npm run dev

# 4. En otra terminal, ejecutar búsqueda masiva
node buscar-negocios.mjs
```

## 🔧 Configuración

### Requisitos previos:
1. **LM Studio** corriendo en puerto 1234 con modelo QWEN 2.5 7B
2. **Google Custom Search API Key** (obtener en: https://console.cloud.google.com/)
3. **Node.js 18+**

### Variables de entorno (.env):
```env
GOOGLE_SEARCH_API_KEY=tu_api_key
GOOGLE_SEARCH_ENGINE_ID=tu_search_engine_id
```

## 📖 Uso

### Búsqueda Masiva Automática

El script `buscar-negocios.mjs` busca en **60+ categorías** de negocios locales:

```bash
node buscar-negocios.mjs
```

**Categorías incluidas:**
- 🍔 Comida: Plazoletas, food trucks, cafeterías, panaderías
- 💇 Servicios: Peluquerías, barberías, spas, salones
- 🛍️ Retail: Boutiques, joyerías, floristerías, artesanías  
- 🔧 Técnicos: Talleres mecánicos, lavanderías, cerrajerías
- 💪 Salud: Gimnasios, consultorios, veterinarias
- 🎓 Educación: Academias de música, baile, idiomas
- Y muchas más...

**Resultados:**
- ✅ Archivo CSV con todos los negocios encontrados
- 💾 Base de datos actualizada (db.json)
- 📊 Análisis de calidad de cada sitio web (score 0-100)

### Buscar por Categoría Específica

Desde la interfaz web:
1. Ve a http://localhost:3000/colombia-trends
2. Ingresa la categoría (ej: "plazoleta de comidas cali")
3. Ajusta el límite (recomendado: 25)
4. Click en "Buscar Empresas"

## 📊 Tipos de Negocios Objetivo

El sistema busca específicamente:

✅ **Negocios IDEALES:**
- Pequeños y locales (no cadenas)
- Recién creados (últimos 3-6 meses)
- Con buenas reviews pero SIN página web
- Página web muy vieja/fea (score > 50/100)
- Tienen contacto (email/WhatsApp)

❌ **Excluidos:**
- Cadenas grandes (Teriyaki, Il Forno, etc.)
- Franquicias nacionales
- Sitios web modernos y profesionales
- Páginas sin información de contacto

## 🎯 Ejemplos de Éxito

**Casos reales encontrados:**
1. **Plaza 360** - Plazoleta de comidas en Cali, trending en último mes, sin página web ✅
2. **Cia Santimar** - Muy buenas reviews en Google Maps, página web paupérrima ✅

## 🔍 Cómo Funciona

1. **Búsqueda en Noticias**: Encuentra negocios mencionados en noticias locales recientes
2. **Google Custom Search**: Busca negocios con términos ultra-específicos
3. **Extracción de Contactos**: Scraping de emails, teléfonos y WhatsApp
4. **Análisis con QWEN**: IA evalúa la calidad del sitio (diseño, responsive, modernidad)
5. **Filtrado Inteligente**: Solo incluye negocios pequeños que necesitan ayuda
6. **Exportación**: CSV listo para usar en Excel

## 📁 Estructura de Archivos

```
buscar-negocios.mjs          # Script principal de búsqueda masiva
db.json                      # Base de datos local
src/
  lib/
    trends-scraper.ts        # Scraper original
    local-trends-scraper.ts  # Scraper optimizado para negocios locales
    llm-analyzer.ts          # Integración con LM Studio
  app/
    api/colombia-trends/     # API endpoint
    colombia-trends/         # Interfaz web
```

## 🎨 Personalización

### Cambiar ciudad objetivo:
Editar `buscar-negocios.mjs`, línea 67:
```javascript
const CIUDAD = 'medellín' // o 'bogotá', 'barranquilla', etc.
```

### Agregar categorías:
Editar el array `CATEGORIAS` en `buscar-negocios.mjs`

### Ajustar límite por categoría:
```javascript
const LIMITE_POR_CATEGORIA = 15 // cambiar según necesidad
```

## 📈 Métricas del Análisis

**Score de Calidad (0-100):**
- **0-25**: Sitio web excelente, moderno
- **26-50**: Sitio aceptable, pocas mejoras
- **51-75**: Sitio viejo, necesita rediseño ✅
- **76-100**: Sitio muy malo o sin sitio ✅

**Factores evaluados por QWEN:**
- Diseño responsive
- Estilo visual (colores, fuentes)
- Estructura y navegación
- HTTPS / Seguridad
- Contenido y llamados a la acción

## 🤝 Contribuir

Este proyecto está en desarrollo activo. Pull requests son bienvenidos.

## 📝 Licencia

MIT

## 🆘 Troubleshooting

**Error: LM Studio no disponible**
- Verifica que LM Studio esté corriendo
- Debe estar en http://localhost:1234
- Carga el modelo QWEN 2.5 7B Instruct

**Error: Google API Key inválida**
- Verifica que la API key esté activa en Google Cloud Console
- Asegúrate de tener Custom Search API habilitada
- Revisa el límite de queries diarias (100 gratis, 10k pagadas)

**Muy pocos resultados**
- Prueba con términos más genéricos
- Aumenta el límite por categoría
- Verifica que el LLM no esté siendo muy estricto
3. **Send**: Customize email → Add portfolio links → Send to selected companies

## 🛠️ Tech Stack

- Next.js 14 + TypeScript
- Tailwind CSS
- LowDB (JSON database)
- Nodemailer
- Google/Bing Search APIs

## 📝 License

ISC

---

**For detailed setup and usage instructions, see [SETUP_GUIDE.md](SETUP_GUIDE.md)**
