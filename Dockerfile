FROM php:8.3-apache
COPY --from=composer:2 /usr/bin/composer /usr/local/bin/composer
RUN apt-get update && apt-get install -y --no-install-recommends unzip ca-certificates \
    && docker-php-ext-install pdo_mysql && a2enmod rewrite \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /var/www/html
COPY homefeast/backend/composer.* backend/
RUN composer install --working-dir=backend --no-dev --no-interaction --prefer-dist --no-scripts --no-plugins \
    && php -r 'foreach (["mbstring","curl","pdo_mysql"] as $ext) if (!extension_loaded($ext)) exit(1);'
COPY homefeast/backend/ backend/
COPY homefeast/frontend/ frontend/
COPY homefeast/deploy/apache.conf /etc/apache2/conf-enabled/homefeast.conf
RUN cp backend/config/config.example.php backend/config/config.php \
    && mkdir -p backend/logs && chown www-data:www-data backend/logs \
    && find backend -path backend/vendor -prune -o -name '*.php' -print0 | xargs -0 -n1 php -l
EXPOSE 80
CMD ["sh", "-ec", "php backend/dao/initDemo.php && exec apache2-foreground"]
