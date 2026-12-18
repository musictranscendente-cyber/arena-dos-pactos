#!/usr/bin/env bash
# Transforma o vídeo de apresentação de um campeão (Grok, fundo verde ou magenta) na animação da tela de VS.
# Uso:  bash ferramentas/campeao_video.sh <video.mp4> <id-da-carta>   (fundo verde ou magenta: a cor é lida do canto do vídeo)
# Opções: DEST=src/ui/img/emotes ALTURA=240 (emoticons), CRF=41 (arquivo menor), BORDA=60 (suaviza o que foi cortado pela borda do vídeo), SIM=0.25 (apaga também fundo que clareou), BLEND=0.15 (brilho da borda mais transparente), DESPILL=0 (não neutraliza o verde da borda), GK=0.8 (fogo/brilho sem tom verde)
# Gera: src/ui/img/campeoes/<id>.webm  (vídeo VP9 com fundo transparente, em loop, 480 px de altura, sem som)
set -euo pipefail
VIDEO="$1"; ID="$2"
ALTURA=${ALTURA:-480}; CRF=${CRF:-36}; DEST=${DEST:-src/ui/img/campeoes}
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
# cor do fundo: a do canto do primeiro quadro (o Grok não usa o verde exato)
ffmpeg -v error -y -i "$VIDEO" -frames:v 1 "$TMP/q.png"
HEX=$(convert "$TMP/q.png" -crop 8x8+4+4 -resize 1x1\! -format '%[hex:p{0,0}]' info:)
FILTRO="chromakey=0x${HEX:0:6}:${SIM:-0.15}:${BLEND:-0.07},format=rgba"
# fundo verde: o verde que vazou para a borda e para os brilhos vira neutro (o verde nunca passa do vermelho/azul);
# o amarelo e o dourado ficam iguais. Fundo magenta: nada a tirar (o verde do personagem fica).
R=$((16#${HEX:0:2})); G=$((16#${HEX:2:2}))
# GK=0.8: limita o verde mais forte ainda (fogo e brilho amarelo meio transparentes não ficam esverdeados)
GV="g(X,Y)"; [ "${DESPILL:-1}" = 1 ] && [ "$G" -gt "$R" ] && GV="min(g(X,Y),max(r(X,Y),b(X,Y))*${GK:-1})"
# BORDA=N: o que encosta nas bordas do vídeo (asa, capa cortada) some aos poucos em N px, em vez de ter um corte reto
AV="alpha(X,Y)"; [ "${BORDA:-0}" -gt 0 ] && AV="alpha(X,Y)*min(1,min(min(X,W-1-X),Y)/${BORDA})"
FILTRO="$FILTRO,geq=r='r(X,Y)':g='$GV':b='b(X,Y)':a='$AV'"
# caixa que cabe o personagem em todos os quadros (ignora a sujeira quase transparente)
ffmpeg -v error -y -i "$VIDEO" -vf "fps=8,$FILTRO,format=rgba" "$TMP/f%03d.png"
CAIXA=$(convert "$TMP"/f*.png -channel A -threshold 12% -morphology Open Disk:5 +channel -background none -layers merge -format '%@' info:)
read -r W H X Y <<<"$(echo "$CAIXA" | sed -E 's/([0-9]+)x([0-9]+)\+([0-9]+)\+([0-9]+)/\1 \2 \3 \4/')"
# folga de 24 px em volta (o brilho fraco da aura não fica cortado reto)
read -r VW VH <<<"$(identify -format '%w %h' "$TMP/q.png")"
P=24; X=$((X>P?X-P:0)); Y=$((Y>P?Y-P:0)); W=$((W+2*P)); H=$((H+2*P)); [ $((X+W)) -gt $VW ] && W=$((VW-X)); [ $((Y+H)) -gt $VH ] && H=$((VH-Y))
# com BORDA, o brilho fraco que passa da caixa não pode ser cortado reto: aumenta a caixa até a borda do vídeo
if [ "${BORDA:-0}" -gt 0 ]; then
  read -r VW VH <<<"$(identify -format '%w %h' "$TMP/q.png")"
  X=0; W=$VW; H=$((Y + H)); Y=0
fi
mkdir -p "$DEST"
ffmpeg -v error -y -i "$VIDEO" -vf "$FILTRO,crop=$W:$H:$X:$Y,scale=-2:$ALTURA:flags=lanczos,format=yuva420p" \
  -c:v libvpx-vp9 -b:v 0 -crf $CRF -row-mt 1 -an "$DEST/$ID.webm"
echo "$DEST/$ID.webm  (cor $HEX, recorte ${W}x${H}+$X+$Y)  $(du -h "$DEST/$ID.webm" | cut -f1)"
