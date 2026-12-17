import type { Character } from '../api/rickAndMorty';

export function CharacterList({ characters }: { characters: Character[] }) {
  return (
    <ul>
      {characters.map((character) => (
        <li key={character.id}>
          <img src={character.image} alt={character.name} width={80} height={80} />
          <h2>{character.name}</h2>
          <p>
            {character.status} · {character.species}
          </p>
        </li>
      ))}
    </ul>
  );
}
