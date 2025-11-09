-- phpMyAdmin SQL Dump
-- version 5.2.2
-- https://www.phpmyadmin.net/
--
-- Хост: localhost
-- Время создания: Ноя 09 2025 г., 19:30
-- Версия сервера: 8.0.43-34
-- Версия PHP: 7.4.33

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- База данных: `test`
--

-- --------------------------------------------------------

--
-- Структура таблицы `categories`
--

CREATE TABLE IF NOT EXISTS `categories` (
  `id` int UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Дамп данных таблицы `categories`
--

INSERT INTO `categories` (`id`, `name`, `created_at`, `updated_at`) VALUES
(1, 'Доставка', '2025-11-09 19:07:26', NULL),
(2, 'Обслуживание', '2025-11-09 19:07:34', NULL),
(3, 'Цены', '2025-11-09 19:07:42', NULL);

-- --------------------------------------------------------

--
-- Структура таблицы `reviews`
--

CREATE TABLE IF NOT EXISTS `reviews` (
  `id` bigint UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `text` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `files` json DEFAULT NULL,
  `status` enum('pending','approved','rejected') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ;

--
-- Дамп данных таблицы `reviews`
--

INSERT INTO `reviews` (`id`, `full_name`, `email`, `text`, `files`, `status`, `created_at`, `updated_at`) VALUES
(1, 'Иван Иванов', 'i_ivanov@mail.ru', 'Очень быстрая доставка, приятные цены.', NULL, 'approved', '2025-11-09 19:17:52', '2025-11-09 19:24:23'),
(2, 'Петров Сергей', 'ps@ya.ru', 'Спасибо менеджерам, помогли разобраться.', '[\"uploads/img_6910bf188be416.93121672.jpg\"]', 'pending', '2025-11-09 19:19:36', NULL),
(3, 'Никодим Сергеевич', 'nik@gmial.com', 'Цены ниже чем у конкурентов!', '[\"uploads/img_6910bf9126cbe3.16325191.jpg\", \"uploads/img_6910bf9126f520.39503431.jpg\"]', 'rejected', '2025-11-09 19:21:37', '2025-11-09 19:24:25'),
(4, 'Лидия Степанова', 'lid1212@mail.ru', 'Менеджеры дали дополнительную скидку!', NULL, 'pending', '2025-11-09 19:22:48', NULL),
(5, 'Виктор Сергеев', 'vik@yahoo.com', 'Спасибо! Отредактировано.', '[\"uploads/img_6910c18c764359.25250295.jpg\"]', 'approved', '2025-11-09 19:27:05', '2025-11-09 19:30:04');

-- --------------------------------------------------------

--
-- Структура таблицы `review_category`
--

CREATE TABLE IF NOT EXISTS `review_category` (
  `review_id` bigint UNSIGNED NOT NULL,
  `category_id` int UNSIGNED NOT NULL,
  PRIMARY KEY (`review_id`,`category_id`),
  KEY `category_id` (`category_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Дамп данных таблицы `review_category`
--

INSERT INTO `review_category` (`review_id`, `category_id`) VALUES
(1, 1),
(5, 1),
(2, 2),
(4, 2),
(1, 3),
(3, 3),
(4, 3);

--
-- Ограничения внешнего ключа сохраненных таблиц
--

--
-- Ограничения внешнего ключа таблицы `review_category`
--
ALTER TABLE `review_category`
  ADD CONSTRAINT `review_category_ibfk_1` FOREIGN KEY (`review_id`) REFERENCES `reviews` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `review_category_ibfk_2` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE CASCADE;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
