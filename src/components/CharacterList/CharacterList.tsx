import { Link } from '@tanstack/react-router';

import type { Character } from '../../api/rickAndMorty';
import type { CharactersSearch } from '../../router/searchParams';

interface CharacterListProps {
  characters: Character[];
  search: CharactersSearch;
}

export function CharacterList({ characters, search }: CharacterListProps) {
  return (
    <ul>
      {characters.map((character) => (
        <li key={character.id}>
          <Link
            to="/characters/$characterId"
            params={{ characterId: String(character.id) }}
            search={search}
          >
            <img src={character.image} alt={character.name} width={80} height={80} />
            <h2>{character.name}</h2>
            <p>
              {character.status} · {character.species}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
