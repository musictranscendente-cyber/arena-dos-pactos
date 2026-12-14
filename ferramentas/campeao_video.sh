#!/usr/bin/env bash
# Transforma o vídeo de apresentação de um campeão (Grok, fundo verde ou magenta) na animação da tela de VS.
# Uso:  bash ferramentas/campeao_video.sh <video.mp4> <id-da-carta>   (fundo verde ou magenta: a cor é lida do canto do vídeo)
# Opções: CRF=41 (arquivo menor), DESPILL=0 (personagem amarelo/dourado: sem tirar o reflexo verde, para não ficar laranja)
# Gera: src/ui/img/campeoes/<id>.webm  (vídeo VP9 com fundo transparente, em loop, 480 px de altura, sem som)
set -euo pipefail
VIDEO="$1"; ID="$2"
ALTURA=${ALTURA:-480}; CRF=${CRF:-36}
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
# cor do fundo: a do canto do primeiro quadro (o Grok não usa o verde exato)
ffmpeg -v error -y -i "$VIDEO" -frames:v 1 "$TMP/q.png"
HEX=$(convert "$TMP/q.png" -crop 8x8+4+4 -resize 1x1\! -format '%[hex:p{0,0}]' info:)
# despill tira o reflexo verde da borda e dos brilhos; em personagem amarelo/dourado use DESPILL=0 (ele puxa o amarelo para o laranja)
FILTRO="chromakey=0x${HEX:0:6}:0.15:0.07"
[ "${DESPILL:-1}" = 1 ] && FILTRO="$FILTRO,despill=type=green"
# caixa que cabe o personagem em todos os quadros (ignora a sujeira quase transparente)
ffmpeg -v error -y -i "$VIDEO" -vf "fps=8,$FILTRO,format=rgba" "$TMP/f%03d.png"
CAIXA=$(convert "$TMP"/f*.png -channel A -threshold 60% -morphology Open Disk:5 +channel -background none -layers merge -format '%@' info:)
read -r W H X Y <<<"$(echo "$CAIXA" | sed -E 's/([0-9]+)x([0-9]+)\+([0-9]+)\+([0-9]+)/\1 \2 \3 \4/')"
mkdir -p src/ui/img/campeoes
ffmpeg -v error -y -i "$VIDEO" -vf "$FILTRO,crop=$W:$H:$X:$Y,scale=-2:$ALTURA:flags=lanczos,format=yuva420p" \
  -c:v libvpx-vp9 -b:v 0 -crf $CRF -row-mt 1 -an "src/ui/img/campeoes/$ID.webm"
echo "src/ui/img/campeoes/$ID.webm  (cor $HEX, recorte ${W}x${H}+$X+$Y)  $(du -h "src/ui/img/campeoes/$ID.webm" | cut -f1)"
