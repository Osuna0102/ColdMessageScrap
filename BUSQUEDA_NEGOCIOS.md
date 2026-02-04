# Búsqueda de Negocios Locales - Guía de Uso

## 🆕 Nuevas Características

### 1. **Reinicio Automático desde Errores 429**
El script `buscar-negocios.mjs` ahora:
- ✅ Guarda progreso después de cada categoría exitosa
- ✅ Reinicia automáticamente desde la última categoría completada
- ✅ Implementa retry con backoff exponencial (10s, 20s, 40s, 80s, 160s)
- ✅ Continúa en el mismo archivo CSV si se interrumpe

### 2. **🗺️ Google Maps/Places API (RECOMENDADO)**
Nueva opción usando `buscar-negocios-maps.mjs`:
- ✅ Datos más precisos y verificados
- ✅ Reviews recientes = negocios activos
- ✅ Información de contacto directa de Google
- ✅ Menos rate limits que Google Search
- ✅ Rating y número de reviews incluidos

## 📋 Cómo Usar

### Opción 1: Google Maps (Recomendado) 🗺️

```bash
# 1. Configurar API Key de Google Places
# Obtener en: https://console.cloud.google.com/apis/credentials
# Habilitar: Places API, Maps JavaScript API

# 2. Agregar a .env.local
GOOGLE_PLACES_API_KEY=tu_api_key_aqui

# 3. Iniciar el servidor de desarrollo
npm run dev

# 4. En otra terminal, ejecutar el script
node buscar-negocios-maps.mjs
```

**Ventajas:**
- ✅ Negocios con reviews recientes (últimos 3 meses)
- ✅ Datos de contacto verificados
- ✅ Ratings y reviews para priorizar
- ✅ Filtrado automático de cadenas grandes
- ✅ Información de dirección precisa

### Opción 2: Google Search (Original) 🔍

```bash
# 1. Configurar API Keys
GOOGLE_SEARCH_API_KEY=tu_api_key
GOOGLE_SEARCH_ENGINE_ID=tu_engine_id

# 2. Ejecutar script mejorado con retry
node buscar-negocios.mjs
```

**Si se interrumpe por errores 429:**
- El script guardará el progreso automáticamente
- Simplemente ejecuta de nuevo: `node buscar-negocios.mjs`
- Continuará desde donde se quedó

## 🔧 Configuración de Google Places API

### Paso 1: Crear Proyecto en Google Cloud
1. Ve a https://console.cloud.google.com
2. Crear nuevo proyecto o seleccionar existente
3. Habilitar APIs necesarias (MUY IMPORTANTE):
   - **Places API (New)** - https://console.cloud.google.com/marketplace/product/google/places-backend.googleapis.com
   - ⚠️ NO habilites la legacy "Places API" - busca específicamente "Places API (New)"
   - Maps JavaScript API (opcional)
   - Geocoding API (opcional)

### Paso 2: Crear API Key
1. Ir a "Credenciales" → "Crear credenciales" → "API Key"
2. Copiar la API Key generada
3. (Recomendado) Restringir la API Key:
   - Restricción de aplicación: Direcciones IP
   - Restricción de API: Places API, Maps JavaScript API

### Paso 3: Configurar Facturación
- Google Places API tiene un free tier generoso
- **Gratis:** 
  - Text Search: $17 USD de crédito gratis al mes
  - Place Details: $17 USD de crédito gratis al mes
- Aproximadamente **1,000 búsquedas gratis al mes**

### Paso 4: Agregar a tu proyecto
```bash
# .env.local
GOOGLE_PLACES_API_KEY=AIzaSy...tu_key_aqui
```

## 📊 Archivos de Salida

### CSV con Google Maps
```csv
Nombre,Website,Email,Telefono,WhatsApp,Categoria,Ciudad,Rating,TotalReviews,ReviewsRecientes,Direccion,Score,NecesitaRediseño,Razones,FechaEncontrado
"Café Artesanal","https://...",,"312 345 6789",,cafetería,cali,4.5,120,8,"Calle 5 #...",65,Sí,"...",2026-01-29
```

**Nuevas columnas:**
- `Rating`: Calificación en Google Maps (1-5 estrellas)
- `TotalReviews`: Total de reviews
- `ReviewsRecientes`: Reviews en últimos 3 meses
- `Direccion`: Dirección física del negocio

### Archivos de Progreso
- `buscar-negocios-progress.json` - Para script de Google Search
- `buscar-negocios-maps-progress.json` - Para script de Google Maps

Estos archivos permiten reanudar la búsqueda si se interrumpe.

## 💡 Tips de Uso

### Priorizar Contactos
1. **Con WhatsApp** - Más fácil de contactar
2. **Con Email** - Para propuestas formales
3. **Con Teléfono** - Para llamadas directas
4. **Solo con Website** - Buscar formulario de contacto

### Filtrar por Calidad
```excel
// En Excel/Google Sheets

// Negocios activos con buen rating
= Y(Rating > 4.0, ReviewsRecientes > 0)

// Negocios pequeños (menos saturados)
= TotalReviews < 100

// Necesitan web moderna
= NecesitaRediseño = "Sí"

// Tienen contacto
= O(Email <> "", WhatsApp <> "", Telefono <> "")
```

### Evitar Rate Limits
1. **Google Maps API:** 
   - Delay de 3 segundos entre categorías
   - Límite: ~1,000 búsquedas/día (free tier)

2. **Google Search API:**
   - Delay de 2 segundos entre categorías
   - Backoff exponencial si hay 429
   - Límite: 100 búsquedas/día (free tier)

## 🐛 Troubleshooting

### "Request failed with status code 429"
**Solución con el script actualizado:**
1. El script reintentará automáticamente con delays crecientes
2. Si persiste, espera unos minutos y ejecuta de nuevo
3. El progreso se guardó, continuará desde donde se quedó

### "GOOGLE_PLACES_API_KEY no configurada"
```bash
# Verificar que existe en .env.local
cat .env.local | grep GOOGLE_PLACES_API_KEY

# Si no existe, agregarla
echo 'GOOGLE_PLACES_API_KEY=tu_key' >> .env.local

# Reiniciar el servidor dev
npm run dev
```

### "Error de Places API: REQUEST_DENIED" o "403 Forbidden"
**Causa:** Estás usando la Places API legacy o no has habilitado Places API (New)

**Solución:**
1. Ve a https://console.cloud.google.com/apis/library
2. Busca "Places API (New)" (NO la legacy "Places API")
3. Haz clic en "Places API (New)"
4. Haz clic en "ENABLE" (Habilitar)
5. Espera 1-2 minutos para que se propague
6. Reinicia el script

**También verifica:**
- Que la API Key es correcta en `.env`
- Que no hay restricciones que bloqueen la API en la API Key

### "No se encontraron lugares"
- Verificar que la categoría existe en español
- Probar con términos más generales
- Verificar que la ciudad está en COLOMBIA_CITIES en google-maps-scraper.ts

## 🎯 Estrategia Recomendada

1. **Usar Google Maps primero** para obtener datos precisos
2. **Filtrar por reviews recientes** (negocios activos)
3. **Priorizar rating alto** (4.0+) pero pocos reviews (<100) = negocios pequeños exitosos
4. **Verificar que necesiten web** (NecesitaRediseño = Sí o Sin web)
5. **Contactar en orden:** WhatsApp → Email → Teléfono

## 📈 Métricas Esperadas

Con Google Maps:
- ✅ ~70-80% tienen algún contacto (teléfono/email/WhatsApp)
- ✅ ~50% necesitan rediseño o no tienen web
- ✅ ~30-40% son buenos prospectos (activos + necesitan web + tienen contacto)

Con Google Search:
- ⚠️ ~40-50% tienen contacto
- ⚠️ Más falsos positivos (sitios no relacionados)
- ⚠️ Más rate limits

## 🚀 Próximos Pasos

Después de obtener el CSV:
1. Importar a CRM o Google Sheets
2. Crear campaña de cold email/WhatsApp
3. Personalizar mensaje según datos (rating, reviews, etc.)
4. Hacer seguimiento de respuestas

## ❓ Preguntas Frecuentes

**¿Cuánto cuesta usar Google Places API?**
- Gratis hasta ~1,000 búsquedas/mes
- Después: ~$0.017 por búsqueda

**¿Puedo cambiar la ciudad?**
- Sí, edita `CIUDAD` en el script
- Ciudades disponibles: cali, bogotá, medellín, barranquilla, cartagena, etc.

**¿Puedo agregar más categorías?**
- Sí, edita el array `CATEGORIAS` en el script
- Usa términos en español como aparecen en Google Maps

**¿Cómo limpio el progreso guardado?**
```bash
# Para reiniciar desde cero
rm buscar-negocios-progress.json
rm buscar-negocios-maps-progress.json
```
