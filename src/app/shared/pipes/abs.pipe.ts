import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'abs',
  standalone: true // Fondamentale in Angular 21
})
export class AbsPipe implements PipeTransform {
  transform(value: number | null | undefined): number {
    if (value === null || value === undefined) return 0;
    return Math.abs(value);
  }
}