#!/usr/bin/env bash
# Transforma o vídeo de um Efeito de Vitória (Grok, fundo PRETO) no vídeo do jogo.
# O preto vira transparente: a opacidade de cada ponto é o brilho dele (o mais claro de R, G, B) e a cor é
# "clareada" de volta (fica igual ao original quando desenhada sobre o preto). As bordas do quadro somem aos
# poucos, para nada aparecer cortado reto.
# Uso:  bash ferramentas/efeito_video.sh <video.mp4> <id>      (ex.: fx-meteoro)
# Gera: src/ui/img/efeitos/<id>.webm  (480x480, VP9 com transparência, sem som)
set -euo pipefail
VIDEO="$1"; ID="$2"; B="${BORDA:-70}"; CRF="${CRF:-36}"
F="min(1,min(min(X,W-1-X),min(Y,H-1-Y))/$B)"
mkdir -p src/ui/img/efeitos
A="max(max(r(X,Y),g(X,Y)),b(X,Y))"
ffmpeg -v error -y -i "$VIDEO" -vf "scale=480:480:flags=lanczos,format=rgba,geq=r='min(255,r(X,Y)*255/max($A,1))':g='min(255,g(X,Y)*255/max($A,1))':b='min(255,b(X,Y)*255/max($A,1))':a='$A*$F',format=yuva420p" \
  -c:v libvpx-vp9 -b:v 0 -crf "$CRF" -row-mt 1 -an "src/ui/img/efeitos/$ID.webm"
echo "src/ui/img/efeitos/$ID.webm  $(du -h "src/ui/img/efeitos/$ID.webm" | cut -f1)"
