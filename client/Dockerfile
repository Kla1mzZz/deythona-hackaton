# 1. Используем Node.js
FROM node:20-alpine

# 2. Рабочая директория
WORKDIR /app

# 3. Копируем зависимости
COPY package*.json ./

# 4. Устанавливаем их
RUN npm install

# 5. Копируем всё остальное
COPY . .

# 6. Собираем проект (Next.js создаст папку .next)
RUN npm run build

# 7. Указываем порт (по умолчанию Next.js использует 3000)
EXPOSE 3000

# 8. Запускаем сервер Next.js
CMD ["npm", "run", "start"]