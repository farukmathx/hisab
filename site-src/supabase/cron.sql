create extension if not exists pg_cron; create extension if not exists pg_net;
select cron.schedule('hisab-remind', '2 * * * *', $$ select net.http_post(url := '__URL__/functions/v1/remind', headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron', (select v from private.config where k = 'cron')), body := '{}'::jsonb) $$);
