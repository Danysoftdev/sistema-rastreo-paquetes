FROM node:20-alpine

WORKDIR /usr/src/app

# Cliente de Docker dentro del contenedor
# (si 'docker-cli-compose' no existe en tu Alpine, puedes probar con 'docker-compose')
RUN apk add --no-cache docker-cli docker-cli-compose bash

COPY package*.json ./
RUN npm install --only=production

COPY . .

EXPOSE 8082

CMD ["node", "server.js"]
