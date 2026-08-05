const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

const DOWNLOAD_FOLDER = path.join(__dirname, 'videos_descargados');
if (!fs.existsSync(DOWNLOAD_FOLDER)) fs.mkdirSync(DOWNLOAD_FOLDER);

app.post('/descargar', (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: "Falta la URL" });

    const idUnico = Date.now();
    const outputTemplate = path.join(DOWNLOAD_FOLDER, `${idUnico}_%(title)s.%(ext)s`);
    
    // Filtro automático: si es TikTok busca el video limpio sin marca de agua
    const formato = url.includes('tiktok.com') ? 'download_addr/best' : 'bestvideo+bestaudio/best';
    
    // Ejecuta el extractor universal directo desde la consola del servidor
    const comando = `npx @yt-dlp/executable -f "${formato}" -o "${outputTemplate}" "${url}"`;

    exec(comando, (error) => {
        if (error) return res.status(500).json({ error: "Error al procesar el video" });

        // Busca el archivo descargado en la carpeta
        const archivos = fs.readdirSync(DOWNLOAD_FOLDER);
        const archivoFinal = archivos.find(f => f.startsWith(idUnico.toString()));

        if (archivoFinal) {
            const rutaCompleta = path.join(DOWNLOAD_FOLDER, archivoFinal);
            res.download(rutaCompleta, () => {
                fs.unlinkSync(rutaCompleta); // Borra el archivo del servidor después de enviarlo
            });
        } else {
            res.status(404).json({ error: "Archivo no encontrado" });
        }
    });
});

app.listen(5000, () => console.log("🚀 Servidor JavaScript corriendo en el puerto 5000"));
