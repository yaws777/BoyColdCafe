import { PowerSyncContext, useQuery, useStatus } from '@powersync/react';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { db, isSyncConfigured } from './lib/powersync';
import { supabase } from './lib/supabase';

// Development and production builds: reads the local database, so it works offline.
function OfflineMenu() {
  const { data: items, error } = useQuery('SELECT * FROM menu_items ORDER BY name');
  const status = useStatus();

  let syncLabel = status.connected ? 'Online' : 'Offline';
  if (!isSyncConfigured) syncLabel = 'Sync not configured';

  return <MenuScreen items={items} error={error} label={syncLabel} />;
}

// Expo Go: reads Supabase directly, so it needs a connection.
function OnlineMenu() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    supabase
      .from('menu_items')
      .select()
      .order('name')
      .then(({ data, error }) => {
        if (error) setError(error);
        else setItems(data);
      });
  }, []);

  return <MenuScreen items={items} error={error} label="Expo Go: online only" />;
}

function MenuScreen({ items, error, label }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>BoyColdCafe</Text>
      <Text style={styles.status}>{label}</Text>
      {error && <Text style={styles.error}>{error.message}</Text>}
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text>{item.name}</Text>
            <Text>₱{item.price}</Text>
          </View>
        )}
      />
      <StatusBar style="auto" />
    </View>
  );
}

export default function App() {
  if (!db) return <OnlineMenu />;

  return (
    <PowerSyncContext.Provider value={db}>
      <OfflineMenu />
    </PowerSyncContext.Provider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingTop: 64,
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  status: {
    color: '#6b7280',
    marginBottom: 16,
  },
  error: {
    color: '#dc2626',
    marginBottom: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 6,
    padding: 12,
    marginBottom: 8,
  },
});
