CREATE TABLE "answer_aliases" (
	"prompt_id" text NOT NULL,
	"alias_key" text NOT NULL,
	"canonical_id" uuid NOT NULL,
	"kind" text DEFAULT 'seed' NOT NULL,
	CONSTRAINT "answer_aliases_prompt_id_alias_key_pk" PRIMARY KEY("prompt_id","alias_key")
);
--> statement-breakpoint
CREATE TABLE "answer_counts" (
	"puzzle_date" date NOT NULL,
	"slot" smallint NOT NULL,
	"canonical_id" uuid NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "answer_counts_puzzle_date_slot_canonical_id_pk" PRIMARY KEY("puzzle_date","slot","canonical_id")
);
--> statement-breakpoint
CREATE TABLE "answers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"player_id" uuid NOT NULL,
	"puzzle_date" date NOT NULL,
	"slot" smallint NOT NULL,
	"status" text NOT NULL,
	"raw_text" text DEFAULT '' NOT NULL,
	"canonical_id" uuid,
	"correction" text DEFAULT 'none' NOT NULL,
	"points_live" integer DEFAULT 0 NOT NULL,
	"points_final" integer,
	"tier_final" text,
	"is_pearl" boolean DEFAULT false NOT NULL,
	"timed_out" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "canonical_answers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"prompt_id" text NOT NULL,
	"key" text NOT NULL,
	"display" text NOT NULL,
	"prior" real DEFAULT 0 NOT NULL,
	"source" text DEFAULT 'seed' NOT NULL,
	"status" text DEFAULT 'valid' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_dives" (
	"puzzle_date" date PRIMARY KEY NOT NULL,
	"number" integer NOT NULL,
	"status" text DEFAULT 'live' NOT NULL,
	"finalized_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "daily_prompts" (
	"puzzle_date" date NOT NULL,
	"slot" smallint NOT NULL,
	"prompt_id" text NOT NULL,
	CONSTRAINT "daily_prompts_puzzle_date_slot_pk" PRIMARY KEY("puzzle_date","slot")
);
--> statement-breakpoint
CREATE TABLE "dive_results" (
	"player_id" uuid NOT NULL,
	"puzzle_date" date NOT NULL,
	"slots_done" smallint DEFAULT 0 NOT NULL,
	"depth_live_m" integer DEFAULT 0 NOT NULL,
	"depth_final_m" integer,
	"zone_final" text,
	"slot_started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	CONSTRAINT "dive_results_player_id_puzzle_date_pk" PRIMARY KEY("player_id","puzzle_date")
);
--> statement-breakpoint
CREATE TABLE "invalid_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"player_id" uuid NOT NULL,
	"puzzle_date" date NOT NULL,
	"slot" smallint NOT NULL,
	"raw_text" text NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "players" (
	"id" uuid PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"current_streak" integer DEFAULT 0 NOT NULL,
	"best_streak" integer DEFAULT 0 NOT NULL,
	"last_complete_date" date
);
--> statement-breakpoint
CREATE TABLE "prompts" (
	"id" text PRIMARY KEY NOT NULL,
	"text" text NOT NULL,
	"category" text NOT NULL,
	"difficulty" text NOT NULL,
	"validation_rules" text NOT NULL,
	"answer_kind" text NOT NULL,
	"forbidden_keys" text[] DEFAULT '{}'::text[] NOT NULL,
	"pearl_key" text,
	"sources" text[] DEFAULT '{}'::text[] NOT NULL,
	"fun_fact" text DEFAULT '' NOT NULL,
	"content_hash" text DEFAULT '' NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"last_used_on" date
);
--> statement-breakpoint
CREATE TABLE "slot_totals" (
	"puzzle_date" date NOT NULL,
	"slot" smallint NOT NULL,
	"players" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "slot_totals_puzzle_date_slot_pk" PRIMARY KEY("puzzle_date","slot")
);
--> statement-breakpoint
CREATE TABLE "verdict_cache" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"prompt_id" text NOT NULL,
	"input_key" text NOT NULL,
	"raw_text" text DEFAULT '' NOT NULL,
	"verdict" text NOT NULL,
	"canonical_id" uuid,
	"reason" text DEFAULT '' NOT NULL,
	"model" text DEFAULT '' NOT NULL,
	"confidence" real DEFAULT 0 NOT NULL,
	"resolved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "answer_aliases" ADD CONSTRAINT "answer_aliases_prompt_id_prompts_id_fk" FOREIGN KEY ("prompt_id") REFERENCES "public"."prompts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "answer_aliases" ADD CONSTRAINT "answer_aliases_canonical_id_canonical_answers_id_fk" FOREIGN KEY ("canonical_id") REFERENCES "public"."canonical_answers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "answer_counts" ADD CONSTRAINT "answer_counts_canonical_id_canonical_answers_id_fk" FOREIGN KEY ("canonical_id") REFERENCES "public"."canonical_answers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "answers" ADD CONSTRAINT "answers_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "answers" ADD CONSTRAINT "answers_canonical_id_canonical_answers_id_fk" FOREIGN KEY ("canonical_id") REFERENCES "public"."canonical_answers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "canonical_answers" ADD CONSTRAINT "canonical_answers_prompt_id_prompts_id_fk" FOREIGN KEY ("prompt_id") REFERENCES "public"."prompts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_prompts" ADD CONSTRAINT "daily_prompts_prompt_id_prompts_id_fk" FOREIGN KEY ("prompt_id") REFERENCES "public"."prompts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dive_results" ADD CONSTRAINT "dive_results_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verdict_cache" ADD CONSTRAINT "verdict_cache_prompt_id_prompts_id_fk" FOREIGN KEY ("prompt_id") REFERENCES "public"."prompts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "verdict_cache" ADD CONSTRAINT "verdict_cache_canonical_id_canonical_answers_id_fk" FOREIGN KEY ("canonical_id") REFERENCES "public"."canonical_answers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "answers_player_date_slot" ON "answers" USING btree ("player_id","puzzle_date","slot");--> statement-breakpoint
CREATE INDEX "answers_date_slot" ON "answers" USING btree ("puzzle_date","slot");--> statement-breakpoint
CREATE UNIQUE INDEX "canonical_prompt_key" ON "canonical_answers" USING btree ("prompt_id","key");--> statement-breakpoint
CREATE UNIQUE INDEX "daily_prompts_date_prompt" ON "daily_prompts" USING btree ("puzzle_date","prompt_id");--> statement-breakpoint
CREATE INDEX "dive_results_date" ON "dive_results" USING btree ("puzzle_date");--> statement-breakpoint
CREATE INDEX "invalid_player_slot" ON "invalid_attempts" USING btree ("player_id","puzzle_date","slot");--> statement-breakpoint
CREATE UNIQUE INDEX "verdict_prompt_key" ON "verdict_cache" USING btree ("prompt_id","input_key");