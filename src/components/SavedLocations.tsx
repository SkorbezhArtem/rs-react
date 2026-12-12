import type { SavedLocation } from '../hooks/useSavedLocations';
import styles from './SavedLocations.module.css';
import { formatTemperature } from './WeatherSections';

interface SavedLocationRowProps {
  item: SavedLocation;
  onRemove: (id: string) => void;
  onRefetch: (id: string) => void;
}

function SavedLocationRow({ item, onRemove, onRefetch }: SavedLocationRowProps) {
  const isLoading = item.status === 'loading';
  const errorMessage = item.status === 'error' ? item.error : undefined;
  const weatherLabel = item.weather
    ? ` — ${formatTemperature(item.weather.tempC, item.units)} (${item.units}, code: ${item.weather.code})`
    : ` (${item.units})`;

  return (
    <li className={styles.savedItem}>
      <div className={styles.savedInfo}>
        <span>
          <strong>{item.name}</strong>
          {weatherLabel}
        </span>
        {isLoading && (
          <span className={styles.statusLoading} aria-live="polite">
            Refreshing...
          </span>
        )}
        {errorMessage && (
          <span className={styles.statusError} role="alert">
            {errorMessage}
          </span>
        )}
      </div>
      <div className={styles.rowActions}>
        <button
          className={styles.rowButton}
          type="button"
          aria-label={`Refresh ${item.name}`}
          disabled={isLoading}
          onClick={() => onRefetch(item.id)}
        >
          Refresh
        </button>
        <button
          className={`${styles.rowButton} ${styles.removeButton}`}
          type="button"
          aria-label={`Remove ${item.name}`}
          onClick={() => onRemove(item.id)}
        >
          Remove
        </button>
      </div>
    </li>
  );
}

export function SavedLocationsSection(props: {
  items: SavedLocation[];
  onRemove: (id: string) => void;
  onRefetch: (id: string) => void;
}) {
  if (props.items.length === 0) {
    return null;
  }
  return (
    <section className={styles.savedSection} aria-label="Saved locations">
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionHeading}>Saved locations</h2>
        <span className={styles.countBadge}>{props.items.length}</span>
      </div>
      <ul className={styles.savedList}>
        {props.items.map((item) => (
          <SavedLocationRow
            key={item.id}
            item={item}
            onRemove={props.onRemove}
            onRefetch={props.onRefetch}
          />
        ))}
      </ul>
    </section>
  );
}
