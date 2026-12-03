import type { ComponentProps } from 'react'
import { Button } from './Button'

type Props = Omit<ComponentProps<typeof Button>, 'variant'>

/** The one main action on a screen. */
export const PrimaryButton = (props: Props) => <Button variant="primary" {...props} />

/** A calm, tinted action next to the primary one. */
export const SecondaryButton = (props: Props) => <Button variant="secondary" {...props} />
