import {
  column,
  PowerSyncDatabase,
  Schema,
  Table,
  UpdateType,
} from '@powersync/react-native';
import { isRunningInExpoGo } from 'expo';
import { supabase } from './supabase';

const powersyncUrl = process.env.EXPO_PUBLIC_POWERSYNC_URL;

// PowerSync adds the text "id" column itself.
const schema = new Schema({
  menu_items: new Table({
    name: column.text,
    price: column.real,
  }),
});

// Postgres error codes that will fail again on retry:
// bad data (22xxx), constraint violation (23xxx), refused by RLS (42501).
const permanentError = /^(22...|23...|42501)$/;

const connector = {
  async fetchCredentials() {
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;

    let session = data.session;
    if (!session) {
      const result = await supabase.auth.signInAnonymously();
      if (result.error) throw result.error;
      session = result.data.session;
    }

    return { endpoint: powersyncUrl, token: session.access_token };
  },

  // Sends changes made on this device to Supabase.
  async uploadData(database) {
    const transaction = await database.getNextCrudTransaction();
    if (!transaction) return;

    for (const op of transaction.crud) {
      const table = supabase.from(op.table);
      let result;
      if (op.op === UpdateType.PUT) {
        result = await table.upsert({ ...op.opData, id: op.id });
      } else if (op.op === UpdateType.PATCH) {
        result = await table.update(op.opData).eq('id', op.id);
      } else {
        result = await table.delete().eq('id', op.id);
      }

      if (result.error) {
        // Throwing makes PowerSync retry later.
        if (!permanentError.test(result.error.code)) throw result.error;
        console.error('Discarded a rejected change:', op, result.error);
        break;
      }
    }

    await transaction.complete();
  },
};

// Expo Go cannot run the native SQLite module PowerSync needs, so there is no
// local database there and the app reads Supabase directly (online only).
// Development and production builds are offline first.
export const db = isRunningInExpoGo()
  ? null
  : new PowerSyncDatabase({
      schema,
      database: { dbFilename: 'boycoldcafe.db' },
    });

export const isSyncConfigured = Boolean(powersyncUrl);

if (db && isSyncConfigured) db.connect(connector);
