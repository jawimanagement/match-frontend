-- Forward update for log-service-outbox.sql: identical behaviour, index-friendly lookups.
-- Comparing `id::text = $1` casts the CHAR(26) key and forces a sequential scan of the referenced table on every
-- audited write (and for each parent in the dependency graph). Casting the parameter instead (`id = $1::bpchar`)
-- uses the primary-key index; CHAR(26) values are fixed-length, so results are unchanged.
-- Apply after log-service-outbox.sql as its own migration; never edit an applied migration.

CREATE OR REPLACE FUNCTION log_service_graph(root_schema text,root_table text,root_row jsonb) RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE queue jsonb:=jsonb_build_array(jsonb_build_object('table',root_table,'row',root_row));
 item jsonb; result jsonb:='[]'; seen jsonb:='{}'; parent jsonb; edge record; key text; table_name text; row_value jsonb;
BEGIN
 WHILE jsonb_array_length(queue)>0 LOOP
  item:=queue->0; queue:=queue-0; table_name:=item->>'table'; row_value:=item->'row';
  key:=table_name||'/'||(row_value->>'id');
  IF key IS NULL OR seen ? key THEN CONTINUE; END IF;
  seen:=seen||jsonb_build_object(key,true);
  IF table_name='users' THEN row_value:=row_value||jsonb_build_object('password',''); END IF;
  IF jsonb_array_length(result)>4096 THEN RAISE EXCEPTION 'Synchronization dependency graph exceeds supported size'; END IF;
  result:=result||jsonb_build_array(jsonb_build_object('table',table_name,'row',row_value));
  FOR edge IN
   SELECT p.relname parent_table,a.attname child_column,b.attname parent_column
   FROM pg_constraint c JOIN pg_class p ON p.oid=c.confrelid
   JOIN pg_namespace n ON n.oid=p.relnamespace
   JOIN pg_attribute a ON a.attrelid=c.conrelid AND a.attnum=c.conkey[1]
   JOIN pg_attribute b ON b.attrelid=c.confrelid AND b.attnum=c.confkey[1]
   WHERE c.contype='f' AND c.conrelid=to_regclass(format('%I.%I',root_schema,table_name))
    AND cardinality(c.conkey)=1 AND cardinality(c.confkey)=1 AND n.nspname=root_schema
  LOOP
   IF row_value->>edge.child_column IS NULL THEN CONTINUE; END IF;
   EXECUTE format('SELECT to_jsonb(p) FROM %I.%I p WHERE %I=$1::bpchar',root_schema,edge.parent_table,edge.parent_column)
    INTO parent USING row_value->>edge.child_column;
   IF parent IS NOT NULL THEN queue:=queue||jsonb_build_array(jsonb_build_object('table',edge.parent_table,'row',parent)); END IF;
  END LOOP;
 END LOOP;
 RETURN result;
END $$;

CREATE OR REPLACE FUNCTION log_service_capture_change() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE snapshot jsonb; graph jsonb:='[]';
BEGIN
 IF NEW.status::text<>'success' THEN RETURN NEW; END IF;
 IF NEW.reference_column='id' AND NEW.reference_table=ANY(string_to_array('athletes category age_group weight_class weight events contingent participant participant_team draw match_schedule match_schedule_calls weight_verification weight_verification_calls scores final_score winner',' ')) THEN
  IF NEW.operation::text<>'delete' THEN
   EXECUTE format('SELECT to_jsonb(t) FROM %I.%I t WHERE id=$1::bpchar',TG_TABLE_SCHEMA,NEW.reference_table) INTO snapshot USING NEW.reference_value;
   IF snapshot IS NOT NULL THEN graph:=log_service_graph(TG_TABLE_SCHEMA,NEW.reference_table,snapshot); END IF;
  END IF;
 END IF;
 INSERT INTO log_service_source_changes(log_id,source_transaction,operation,reference_table,reference_value,row_data,dependencies)
 VALUES(NEW.id,pg_current_xact_id()::text,NEW.operation::text,NEW.reference_table,NEW.reference_value,snapshot,graph);
 RETURN NEW;
END $$;
