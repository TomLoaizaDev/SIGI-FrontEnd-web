#!/usr/bin/env bash
# =============================================================================
#  publish.sh — Build y push de imágenes SIGI al Docker Hub
#  Ejecutar desde: SIGI-FrontEnd-web/src/
#
#  Uso:
#    chmod +x scripts/publish.sh
#    ./scripts/publish.sh
#
#  Primera vez: asegúrate de haber hecho `docker login` antes.
# =============================================================================

set -euo pipefail

# ── Configura tu usuario de Docker Hub ───────────────────────────────────────
DOCKER_USER="${DOCKER_USER:-}"

if [[ -z "$DOCKER_USER" ]]; then
  read -rp "Tu usuario de Docker Hub: " DOCKER_USER
fi

TAG="${TAG:-latest}"
FRONTEND_IMAGE="$DOCKER_USER/sigi-frontend:$TAG"
BACKEND_IMAGE="$DOCKER_USER/sigi-backend:$TAG"
BACKEND_DIR="../../SIGI-Backend"   # ajusta si tu carpeta tiene otro nombre

echo ""
echo "╔══════════════════════════════════════════════╗"
echo "║          SIGI — Build & Push                ║"
echo "╚══════════════════════════════════════════════╝"
echo "  Usuario:   $DOCKER_USER"
echo "  Tag:       $TAG"
echo "  Frontend:  $FRONTEND_IMAGE"
echo "  Backend:   $BACKEND_IMAGE"
echo ""

# ── 1. Build frontend ─────────────────────────────────────────────────────────
echo "▶ [1/4] Build frontend…"
docker build \
  --platform linux/amd64,linux/arm64 \
  -t "$FRONTEND_IMAGE" \
  -f Dockerfile \
  . \
  --push
echo "✓ Frontend publicado"

# ── 2. Build backend ──────────────────────────────────────────────────────────
echo "▶ [2/4] Build backend…"
docker build \
  --platform linux/amd64,linux/arm64 \
  -t "$BACKEND_IMAGE" \
  -f "$BACKEND_DIR/Dockerfile" \
  "$BACKEND_DIR" \
  --push
echo "✓ Backend publicado"

# ── 3. Generar docker-compose.release.yml con el usuario real ─────────────────
echo "▶ [3/4] Generando docker-compose con imágenes reales…"
sed \
  -e "s|DOCKER_USER/sigi-frontend:latest|$FRONTEND_IMAGE|g" \
  -e "s|DOCKER_USER/sigi-backend:latest|$BACKEND_IMAGE|g" \
  docker-compose.release.yml > docker-compose.release.final.yml
echo "✓ docker-compose.release.final.yml listo"

# ── 4. Generar install.sh con el usuario real ─────────────────────────────────
echo "▶ [4/4] Generando install.sh…"
sed \
  -e "s|DOCKER_USER|$DOCKER_USER|g" \
  -e "s|TAG_PLACEHOLDER|$TAG|g" \
  scripts/install.sh.template > scripts/install.sh
chmod +x scripts/install.sh
echo "✓ scripts/install.sh listo"

echo ""
echo "══════════════════════════════════════════════"
echo "  Listo. Comparte con el usuario:"
echo ""
echo "  Opción A — Un solo comando:"
echo "    curl -fsSL https://raw.githubusercontent.com/TU_REPO/main/scripts/install.sh | bash"
echo ""
echo "  Opción B — Descarga el compose:"
echo "    Envía docker-compose.release.final.yml"
echo "    El usuario ejecuta: docker compose -f docker-compose.release.final.yml up -d"
echo "══════════════════════════════════════════════"
