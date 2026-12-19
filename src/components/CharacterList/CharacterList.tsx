import { Link } from '@tanstack/react-router';

import type { Character } from '../../api/rickAndMorty';
import type { CharactersSearch } from '../../router/searchParams';
import styles from './CharacterList.module.css';

interface CharacterListProps {
  characters: Character[];
  search: CharactersSearch;
}

function getStatusClass(status: string): string {
  const normalized = status.toLowerCase();

  if (normalized === 'alive') {
    return styles.statusAlive;
  }

  if (normalized === 'dead') {
    return styles.statusDead;
  }

  return styles.statusUnknown;
}

export function CharacterList({ characters, search }: CharacterListProps) {
  return (
    <ul className={styles.list}>
      {characters.map((character) => (
        <li className={styles.item} key={character.id}>
          <Link
            className={styles.card}
            to="/characters/$characterId"
            params={{ characterId: String(character.id) }}
            search={search}
          >
            <img
              className={styles.avatar}
              src={character.image}
              alt={character.name}
              width={80}
              height={80}
              loading="lazy"
            />
            <div className={styles.body}>
              <div className={styles.topRow}>
                <h2 className={styles.name}>{character.name}</h2>
                <span className={`${styles.statusBadge} ${getStatusClass(character.status)}`}>
                  {character.status}
                </span>
              </div>
              <p className={styles.meta}>Species: {character.species}</p>
              <p className={styles.meta}>Origin: {character.origin.name}</p>
              <span className={styles.inspect} aria-hidden="true">
                Inspect →
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
