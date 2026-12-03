import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, ViewChild, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { evento } from './evento.config';

const graduacoes = [
  ...Array.from({ length: 10 }, (_, indice) => `${10 - indice}º Dan`),
  ...Array.from({ length: 10 }, (_, indice) => `${indice + 1}º Kyu`)
];

const tiposComprovante = new Map([
  ['pdf', 'application/pdf'],
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['png', 'image/png']
]);

@Component({
  selector: 'app-evento',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent {
  @ViewChild('dialogoConfirmacao', { static: true })
  private dialogoConfirmacao!: ElementRef<HTMLDialogElement>;

  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder).nonNullable;
  readonly evento = evento;
  readonly estado = signal<'inicial' | 'enviando' | 'sucesso' | 'erro'>('inicial');
  readonly codigoInscricao = signal<string | null>(null);
  readonly mensagemPix = signal('');
  readonly graduacoes = graduacoes;
  readonly campos = [
    { id: 'nomeCompleto', label: 'Nome completo', type: 'text', autocomplete: 'name', max: 150, erro: 'Informe seu nome completo.' },
    { id: 'email', label: 'E-mail', type: 'email', autocomplete: 'email', max: 254, erro: 'Informe um e-mail válido.' },
    { id: 'telefone', label: 'Telefone', erro: 'Informe 10 ou 11 dígitos, incluindo o DDD.' },
    { id: 'graduacao', label: 'Kyu ou Dan (graduação)', erro: 'Informe sua graduação.' },
    { id: 'associacao', label: 'Associação', type: 'text', autocomplete: 'organization', max: 150, erro: 'Informe sua associação.' }
  ] as const;
  readonly form = this.fb.group({
    nomeCompleto: ['', [Validators.required, Validators.pattern(/\S+\s+\S[\s\S]*/), Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    telefone: ['', [Validators.required, Validators.pattern(/^\d{10,11}$/)]],
    graduacao: ['', [
      Validators.required,
      (control: AbstractControl<string>) => graduacoes.includes(control.value) ? null : { graduacaoInvalida: true }
    ]],
    associacao: ['', [Validators.required, Validators.pattern(/.*\S.*/), Validators.maxLength(150)]],
    comprovante: new FormControl<File | null>(null, control => {
      const arquivo = control.value as File | null;
      if (!arquivo) return { required: true };
      const extensao = arquivo.name.split('.').pop()?.toLowerCase() ?? '';
      const tipo = tiposComprovante.get(extensao);
      if (!tipo || (arquivo.type && arquivo.type !== tipo)) return { tipo: true };
      if (arquivo.size === 0 || arquivo.size > evento.comprovanteMaxBytes) return { tamanho: true };
      return null;
    })
  });
  readonly trajetoria = [
    'Faixa-preta 6º Dan de Karatê Shotokan.',
    'Coordenador da Seleção Baiana de Karatê e supervisor da FBK.',
    'Ex-integrante das seleções da França, da Guiana Francesa e do Brasil.',
    'Campeão europeu pela ESKA.',
    'Vice-campeão pan-americano.',
    'Tetracampeão brasileiro de Kata Sênior Individual.',
    'Pentacampeão brasileiro de Kata por Equipe Sênior.',
    'Decacampeão brasileiro de estilos.',
    'Bicampeão brasileiro universitário.',
    'Técnico da Seleção Brasileira no Campeonato Mundial de 2017, em Tenerife, na Espanha.',
    'Fisioterapeuta, pós-graduando em Fisioterapia em Terapia Intensiva (UTI) pela Faculdade Santa Casa.'
  ];
  readonly artes = [
    { arquivo: 'capa', legenda: 'Capa do curso' },
    { arquivo: 'tema', legenda: 'Biomecânica do movimento' },
    { arquivo: 'sensei', legenda: 'Sensei Fabrice Chiron' },
    { arquivo: 'local', legenda: 'Data e local' },
    { arquivo: 'inscricoes', legenda: 'Inscrições abertas' },
    { arquivo: 'cartaz', legenda: 'Cartaz do evento' }
  ];

  limitarTelefone(input: HTMLInputElement): void {
    const original = input.value;
    const nacional = original.trimStart().replace(/^\+55/, '');
    const digitos = nacional.replace(/\D/g, '').slice(0, 11);
    if (original === digitos) return;

    const cursor = input.selectionStart ?? original.length;
    const digitosAntes = original.slice(0, cursor).trimStart().replace(/^\+55/, '').replace(/\D/g, '').length;
    this.form.controls.telefone.setValue(digitos);
    input.setSelectionRange(digitosAntes, digitosAntes);
  }

  selecionarComprovante(input: HTMLInputElement): void {
    const controle = this.form.controls.comprovante;
    controle.setValue(input.files?.item(0) ?? null);
    controle.markAsTouched();
  }

  async copiarPix(input: HTMLInputElement): Promise<void> {
    try {
      await navigator.clipboard.writeText(evento.pix);
      this.mensagemPix.set('Chave Pix copiada.');
    } catch {
      input.focus();
      input.select();
      this.mensagemPix.set('Chave Pix selecionada. Copie pelo menu do dispositivo.');
    }
  }

  async inscrever(input: HTMLInputElement): Promise<void> {
    if (this.estado() === 'enviando' || this.estado() === 'sucesso') return;
    this.estado.set('inicial');
    const { comprovante, ...campos } = this.form.getRawValue();
    const dados = {
      nomeCompleto: campos.nomeCompleto.trim(),
      email: campos.email.trim(),
      telefone: campos.telefone.trim(),
      graduacao: campos.graduacao.trim(),
      associacao: campos.associacao.trim()
    };
    this.form.patchValue(dados);
    if (this.form.invalid || !comprovante) {
      this.form.markAllAsTouched();
      return;
    }

    const body = new FormData();
    body.append('dados', JSON.stringify(dados));
    body.append('comprovante', comprovante);
    this.estado.set('enviando');

    try {
      const resposta = await firstValueFrom(this.http.post<{ codigo?: string } | null>(evento.inscricoesUrl, body));
      this.codigoInscricao.set(resposta?.codigo ?? null);
      this.form.reset();
      input.value = '';
    } catch {
      this.estado.set('erro');
      return;
    }

    this.estado.set('sucesso');
    this.dialogoConfirmacao.nativeElement.showModal();
  }
}
