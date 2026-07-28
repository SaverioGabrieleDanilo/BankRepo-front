import { Component, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { AppLang } from '../../../core/i18n/language.util';
import { LanguageService } from '../../../core/i18n/language.service';

@Component({
  selector: 'app-language-switcher',
  standalone: true,
  imports: [TranslatePipe],
  templateUrl: './language-switcher.component.html',
  styleUrls: ['./language-switcher.component.scss'],
})
export class LanguageSwitcherComponent {
  private languageService = inject(LanguageService);

  isOpen = signal<boolean>(false);
  supportedLangs = this.languageService.supportedLangs;

  get currentLang(): AppLang {
    return this.languageService.currentLang;
  }

  toggle(): void {
    this.isOpen.set(!this.isOpen());
  }

  select(lang: AppLang): void {
    this.isOpen.set(false);
    this.languageService.switchLanguage(lang);
  }
}
