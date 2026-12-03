import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { AppComponent } from './app.component';
import { evento } from './evento.config';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
  });

  it('exibe o título do curso e as seis artes', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const pagina = fixture.nativeElement as HTMLElement;
    expect(pagina.querySelector('h1')?.textContent).toContain('Biomecânica nos Katas');
    expect(pagina.querySelectorAll('.galeria img').length).toBe(6);
  });

  it('valida o arquivo, preserva os dados após erro e limpa o formulário após sucesso', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const app = fixture.componentInstance;
    const http = TestBed.inject(HttpTestingController);
    const input = fixture.nativeElement.querySelector('#comprovante') as HTMLInputElement;
    const dados = {
      nomeCompleto: 'Maria Silva',
      email: 'maria@example.com',
      telefone: '11987654321',
      graduacao: '2º Kyu',
      associacao: 'Associação de teste'
    };
    app.form.patchValue({
      ...dados,
      comprovante: new File(['teste'], 'teste.txt', { type: 'text/plain' })
    });
    const telefone = fixture.nativeElement.querySelector('#telefone') as HTMLInputElement;
    telefone.value = '+55 (11) 98765-4321';
    telefone.dispatchEvent(new Event('input'));
    expect(telefone.value).toBe(dados.telefone);
    expect(app.form.controls.telefone.value).toBe(dados.telefone);
    await app.inscrever(input);
    expect(app.form.controls.comprovante.hasError('tipo')).toBeTrue();
    http.expectNone(evento.inscricoesUrl);

    app.form.controls.comprovante.setValue(new File(['%PDF-1.4'], 'pix.pdf', { type: 'application/pdf' }));
    const primeiroEnvio = app.inscrever(input);
    expect(app.estado()).toBe('enviando');
    await app.inscrever(input);
    const requisicao = http.expectOne({ method: 'POST', url: evento.inscricoesUrl });
    const corpo = requisicao.request.body as FormData;
    expect(JSON.parse(corpo.get('dados') as string)).toEqual(dados);
    expect((corpo.get('comprovante') as File).name).toBe('pix.pdf');
    requisicao.flush(null, { status: 500, statusText: 'Erro' });
    await primeiroEnvio;
    expect(app.estado()).toBe('erro');
    expect(app.form.controls.email.value).toBe(dados.email);

    const segundoEnvio = app.inscrever(input);
    http.expectOne(evento.inscricoesUrl).flush({ codigo: 'RK-123456' }, { status: 201, statusText: 'Criado' });
    await segundoEnvio;
    fixture.detectChanges();
    expect(app.estado()).toBe('sucesso');
    expect(fixture.nativeElement.querySelector('#inscricao form')).toBeNull();
    const dialogo = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    expect(dialogo.open).toBeTrue();
    expect(dialogo.querySelector('.codigo-inscricao')?.textContent).toContain('RK-123456');
    dialogo.querySelector('button')?.click();
    expect(dialogo.open).toBeFalse();
    expect(fixture.nativeElement.querySelector('.confirmacao-inscricao:not(dialog) .codigo-inscricao').textContent)
      .toContain('RK-123456');
    expect(app.form.controls.email.value).toBe('');
    expect(app.form.controls.comprovante.value).toBeNull();
    http.verify();
  });
});
