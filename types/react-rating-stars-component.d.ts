declare module 'react-rating-stars-component' {
  import { ComponentType } from 'react'

  interface ReactStarsRatingProps {
    count?: number
    value?: number
    onChange?: (value: number) => void
    size?: number
    edit?: boolean
    color?: string
    activeColor?: string
    half?: boolean
    isHalf?: boolean
    char?: string
    classNames?: string
  }

  const ReactStarsRating: ComponentType<ReactStarsRatingProps>
  export default ReactStarsRating
}