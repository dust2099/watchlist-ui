FROM node:20-alpine

WORKDIR /usr/src/app

# Install dependencies
COPY package*.json ./
RUN npm install

# Copy source code
COPY . .

EXPOSE 5173

# Run Vite dev server exposed to Docker host network
CMD ["npm", "run", "dev", "--", "--host"]