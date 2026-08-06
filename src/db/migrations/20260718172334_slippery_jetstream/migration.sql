CREATE TABLE `items` (
	`id` text PRIMARY KEY NOT NULL,
	`order_id` text NOT NULL,
	`name` text NOT NULL,
	`quantity` real NOT NULL,
	`unit` text NOT NULL,
	`category` text NOT NULL,
	`note` text,
	`checked` integer DEFAULT false NOT NULL,
	`excluded` integer DEFAULT false NOT NULL,
	`last_quantity` real,
	FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` text PRIMARY KEY NOT NULL,
	`vendor_id` text NOT NULL,
	`vendor_name` text NOT NULL,
	`month` integer NOT NULL,
	`year` integer NOT NULL,
	`label` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`sent_at` integer,
	`delivered_at` integer,
	`notes` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `vendors` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`message_format` text DEFAULT 'grouped' NOT NULL,
	`created_at` integer NOT NULL
);
