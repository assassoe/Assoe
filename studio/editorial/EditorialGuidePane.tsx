import { Fragment } from 'react';
import { Box, Card, Container, Heading, Stack, Text } from '@sanity/ui';
import { editorialGuide, type GuideBlock } from './guide';
import './editorialGuide.css';

/** Il testo resta contenuto React: anche caratteri HTML e segnaposto sono solo testo. */
function InlineText({ text }: { text: string }) {
  return <>{text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.startsWith('**') && part.endsWith('**')
      ? <strong key={index}>{part.slice(2, -2)}</strong>
      : <Fragment key={index}>{part}</Fragment>,
  )}</>;
}

function GuideContent({ blocks }: { blocks: GuideBlock[] }) {
  return <>{blocks.map((block, index) => {
    if (block.type === 'paragraph') return <p key={index}><InlineText text={block.text} /></p>;
    if (block.type === 'table') return <div key={index} className="editorial-guide__table">
      <table>
        <thead><tr>{block.headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr></thead>
        <tbody>{block.rows.map((row, rowIndex) => <tr key={rowIndex}>
          {row.map((cell, cellIndex) => <td key={cellIndex}><InlineText text={cell} /></td>)}
        </tr>)}</tbody>
      </table>
    </div>;
    if (block.type === 'orderedList') return <ol key={index}>
      {block.items.map((item) => <li key={item}><InlineText text={item} /></li>)}
    </ol>;
    return <ul key={index}>
      {block.items.map((item) => <li key={item}><InlineText text={item} /></li>)}
    </ul>;
  })}</>;
}

export function EditorialGuidePane() {
  return <Card height="fill" overflow="auto" padding={[3, 4, 5]}>
    <Container width={2} className="editorial-guide">
      <Stack gap={5}>
        <header>
          <Stack gap={4}>
            <Heading as="h1" size={3}>{editorialGuide.title}</Heading>
            <div><GuideContent blocks={editorialGuide.intro} /></div>
          </Stack>
        </header>
        <Card border radius={2} padding={4} tone="transparent">
          <nav aria-label="Indice della guida editoriale">
            <Stack gap={3}>
              <Text weight="semibold">Vai alla sezione</Text>
              <ul className="editorial-guide__index">
                {editorialGuide.sections.map((section) => <li key={section.id}>
                  <a href={`#${section.id}`}>{section.title}</a>
                </li>)}
              </ul>
            </Stack>
          </nav>
        </Card>
        {editorialGuide.sections.map((section) => <Box as="section" key={section.id}>
          <Heading as="h2" id={section.id} size={1}>{section.title}</Heading>
          <GuideContent blocks={section.blocks} />
        </Box>)}
      </Stack>
    </Container>
  </Card>;
}
