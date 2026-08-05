const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

const DOWNLOAD_FOLDER = path.join(__dirname, 'videos_temporales');
if (!fs.existsSync(DOWNLOAD_FOLDER)) fs.mkdirSync(DOWNLOAD_FOLDER);

app.post('/descargar', (req, res) => {
    const { url, formato } = req.body;
    if (!url) return res.status(400).json({ error: "Falta la URL" });

    const idUnico = Date.now();
    const extension = formato === 'mp3' ? 'mp3' : 'mp4';
    const archivoFinalPath = path.join(DOWNLOAD_FOLDER, `${idUnico}.${extension}`);
    
    // Filtro estricto para forzar formatos limpios sin marcas usando python interno de Render
    let comandoYtdlp = `yt-dlp -f "best" -o "${archivoFinalPath}" "${url}"`;
    
    if (formato === 'mp3') {
        comandoYtdlp = `yt-dlp -x --audio-format mp3 -o "${archivoFinalPath}" "${url}"`;
    } else if (url.includes('tiktok.com')) {
        comandoYtdlp = `yt-dlp -f "download_addr/best" -o "${archivoFinalPath}" "${url}"`;
    }

    exec(comandoYtdlp, (error) => {
        if (error) {
            console.error(error);
            return res.status(500).json({ error: "Error al extraer multimedia" });
        }

        if (fs.existsSync(archivoFinalPath)) {
            res.download(archivoFinalPath, () => {
                fs.unlinkSync(archivoFinalPath); // Limpia el servidor
            });
        } else {
            res.status(404).json({ error: "Archivo no generado" });
        }
    });
});

const PORT = process.env.PORT || 10000;
app.listen(PORT, () => console.log(`🚀 Servidor VMDownLoads activo en puerto ${PORT}`));
