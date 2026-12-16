# Stage 1: Build
FROM node:25-alpine AS build
WORKDIR /app

# Copy package files and install dependencies (layer caching)
COPY package.json package-lock.json* ./
RUN npm ci --legacy-peer-deps

# Copy source and build
COPY . .

# Build arguments for environment variables
ARG VITE_API_URL=http://localhost:8080
ENV VITE_API_URL=$VITE_API_URL

ARG VITE_MOTION_GUEST_URL
ARG VITE_EMAILJS_SERVICE_ID
ARG VITE_EMAILJS_TEMPLATE_ID
ARG VITE_EMAILJS_PUBLIC_KEY
ARG VITE_VINI_JR_SPLINE_SCENE_URL
ARG VITE_ASSISTANT_STREAM_MODE=api
ARG VITE_APP_ENV=production
ARG VITE_CARTO_BASEMAP_KEY

ENV VITE_EMAILJS_SERVICE_ID=$VITE_EMAILJS_SERVICE_ID
ENV VITE_EMAILJS_TEMPLATE_ID=$VITE_EMAILJS_TEMPLATE_ID
ENV VITE_EMAILJS_PUBLIC_KEY=$VITE_EMAILJS_PUBLIC_KEY
ENV VITE_VINI_JR_SPLINE_SCENE_URL=$VITE_VINI_JR_SPLINE_SCENE_URL
ENV VITE_ASSISTANT_STREAM_MODE=$VITE_ASSISTANT_STREAM_MODE
ENV VITE_APP_ENV=$VITE_APP_ENV
ENV VITE_CARTO_BASEMAP_KEY=$VITE_CARTO_BASEMAP_KEY

ENV VITE_SAME_ORIGIN_CHAT=true
RUN npm run build

# Stage 2: Production with Nginx
FROM nginx:alpine AS runtime

# Remove default nginx config
RUN rm /etc/nginx/conf.d/default.conf

# Copy custom nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf
# The external Docker network contains multiple stacks with the alias "api".
ARG CHAT_UPSTREAM=api
RUN sed -i "s/set \$chat_backend api:8080/set \$chat_backend ${CHAT_UPSTREAM}:8080/" /etc/nginx/conf.d/default.conf

# Copy built assets
COPY --from=build /app/dist /usr/share/nginx/html

# Create non-root user
RUN addgroup -g 1001 -S appgroup && \
    adduser -u 1001 -S appuser -G appgroup && \
    chown -R appuser:appgroup /usr/share/nginx/html && \
    chown -R appuser:appgroup /var/cache/nginx && \
    chown -R appuser:appgroup /var/log/nginx && \
    touch /var/run/nginx.pid && \
    chown -R appuser:appgroup /var/run/nginx.pid

# Switch to non-root user
USER appuser

# Expose port
EXPOSE 3000

# Health check (use 127.0.0.1 — localhost can resolve to ::1 and fail)
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
    CMD wget -q --spider http://127.0.0.1:3000/ || exit 1

CMD ["nginx", "-g", "daemon off;"]
