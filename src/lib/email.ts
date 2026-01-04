import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
})

export async function sendEmail(to: string, subject: string, text: string, html?: string) {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    text,
    html: html || text.replace(/\n/g, '<br>'),
  })
}

export function generateEmailTemplate(
  companyName: string,
  niche: string,
  testWebsites: string[]
): { subject: string; text: string; html: string } {
  const subject = `Hola ${companyName}, ¿necesitan una página web?`
  
  const text = `Hola,

Soy Alejandro, desarrollador web independiente. Vi que tienen un negocio de ${niche} y pensé que podrían necesitar una página web moderna.

Les quiero proponer algo diferente: les hago UNA PÁGINA WEB DE PRUEBA completamente gratis. Sin compromiso, sin costos, solo para que vean cómo queda.

¿Qué incluiría?
- Diseño bonito y profesional
- Que funcione bien en celulares
- Formulario para que los clientes les escriban
- Optimizado para que aparezca en Google

Si les gusta, después podemos hablar de personalizarla más, agregar hosting, dominio, etc.

Aquí tienen algunos ejemplos de páginas que he hecho:
${testWebsites.map((site, i) => `${i + 1}. ${site}`).join('\n')}

¿Les gustaría ver qué puedo crear para ${companyName}? Me pueden responder a este correo o escribirme por WhatsApp.

Saludos,
Alejandro Osuna
Desarrollador Web
[Tu número de WhatsApp]`

  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; font-size: 16px; }
    .container { max-width: 500px; margin: 0 auto; padding: 20px; }
    .greeting { font-size: 18px; margin-bottom: 20px; }
    .main-text { margin-bottom: 25px; }
    .highlight { background: #f0f8ff; border-left: 4px solid #4a90e2; padding: 15px; margin: 20px 0; border-radius: 0 8px 8px 0; }
    .examples { background: white; padding: 15px; margin: 20px 0; border-radius: 8px; border: 1px solid #e0e0e0; }
    .examples a { color: #4a90e2; text-decoration: none; display: block; padding: 5px 0; }
    .signature { margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; }
    .contact { color: #666; font-size: 14px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="greeting">
      <strong>Hola,</strong>
    </div>
    
    <div class="main-text">
      Soy <strong>Alejandro</strong>, desarrollador web independiente. Vi que tienen un negocio de <strong>${niche}</strong> y pensé que podrían necesitar una página web moderna.
    </div>
    
    <div class="highlight">
      <strong>Les quiero proponer algo diferente:</strong> les hago UNA PÁGINA WEB DE PRUEBA completamente gratis. Sin compromiso, sin costos, solo para que vean cómo queda.
    </div>
    
    <div class="main-text">
      <strong>¿Qué incluiría?</strong><br>
      • Diseño bonito y profesional<br>
      • Que funcione bien en celulares<br>
      • Formulario para que los clientes les escriban<br>
      • Optimizado para que aparezca en Google
    </div>
    
    <div class="main-text">
      Si les gusta, después podemos hablar de personalizarla más, agregar hosting, dominio, etc.
    </div>
    
    ${testWebsites.length > 0 ? `
    <div class="examples">
      <strong>Aquí tienen algunos ejemplos de páginas que he hecho:</strong><br>
      ${testWebsites.map((site, i) => `<a href="${site}" target="_blank">${i + 1}. ${site}</a>`).join('')}
    </div>
    ` : ''}
    
    <div class="main-text">
      ¿Les gustaría ver qué puedo crear para <strong>${companyName}</strong>? Me pueden responder a este correo o escribirme por WhatsApp.
    </div>
    
    <div class="signature">
      <strong>Saludos,</strong><br>
      <strong>Alejandro Osuna</strong><br>
      <span class="contact">Desarrollador Web<br>
      [Tu número de WhatsApp]</span>
    </div>
  </div>
</body>
</html>`

  return { subject, text, html }
}