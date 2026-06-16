# Use lightweight official Node.js image
FROM node:18-alpine

# Set environment to production
ENV NODE_ENV=production

# Set working directory inside the container
WORKDIR /usr/src/app

# Copy package configurations
COPY package*.json ./

# Install production dependencies only
RUN npm install --omit=dev && npm cache clean --force

# Copy application source files
COPY server.js ./
COPY public/ ./public/

# Expose port (Cloud Run defaults to 8080)
EXPOSE 8080

# Run Express server
CMD ["node", "server.js"]
