import { Button, Card, Stack, Text } from '@sanity/ui';
import { set, type ObjectInputProps } from 'sanity';
import { legacyAidFormSections } from '../../shared/legacyAidForm';

export function AidFormInput(props: ObjectInputProps) {
  let sections;
  try {
    sections = legacyAidFormSections(props.value);
  } catch (error) {
    return <Stack gap={3}>
      <Card padding={3} tone="caution" border radius={2}><Text size={1}>{(error as Error).message}</Text></Card>
      {props.renderDefault(props)}
    </Stack>;
  }
  if (!sections) return props.renderDefault(props);
  return <Stack gap={3}>
    <Card padding={3} tone="caution" border radius={2}>
      <Stack gap={3}>
        <Text size={1}>Sono presenti campi della prima versione. Puoi copiarli nelle sezioni mantenendo testi, opzioni e obbligatorietà. I dati originali rimangono conservati.</Text>
        <Button text="Importa i campi precedenti nelle sezioni" disabled={props.readOnly} onClick={() => {
          if (!props.readOnly) props.onChange(set(sections, ['sections']));
        }} />
      </Stack>
    </Card>
    {props.renderDefault(props)}
  </Stack>;
}
