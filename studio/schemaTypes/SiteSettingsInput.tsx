import { PatchEvent, unset, type ObjectInputProps } from 'sanity';
import { logoAssetChanged } from '../../shared/logoOverrides';

export function SiteSettingsInput(props: ObjectInputProps) {
  return props.renderDefault({
    ...props,
    // I callback dei campi sono già collegati al form: intercettare il solo
    // onChange del documento non intercetterebbe le modifiche all'immagine.
    renderInput: (inputProps) => {
      if (inputProps.path.length !== 1 || inputProps.path[0] !== 'logo') return props.renderInput(inputProps);
      return props.renderInput({
        ...inputProps,
        onChange: (change) => {
          const event = PatchEvent.from(change);
          const documentEvent = event.prefixAll('logo');
          props.onChange(logoAssetChanged(inputProps.value, event.patches)
            ? documentEvent.append(unset(['logoOverrides']))
            : documentEvent);
        },
      });
    },
  });
}
