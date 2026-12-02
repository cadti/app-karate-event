import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';

interface Inscricao {
  id: string;
  nomeCompleto: string;
  email: string;
  telefone: string;
  graduacao: string;
  associacao: string;
  recebidaEm: string;
}

interface Pagina {
  inscricoes: Inscricao[];
  temProxima: boolean;
}

@Component({
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, RouterLink],
  templateUrl: './inscricoes-admin.component.html'
})
export class InscricoesAdminComponent implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly api = '/appcadapi/api/v1/ryukai/admin/inscricoes';
  private token = '';
  readonly form = inject(FormBuilder).nonNullable.group({
    login: ['', Validators.required],
    password: ['', Validators.required]
  });
  readonly resultado = signal<Pagina | null>(null);
  readonly pagina = signal(0);
  readonly ocupado = signal(false);
  readonly erro = signal('');
  readonly arquivo = signal<{ url: string; nome: string } | null>(null);

  async entrar(): Promise<void> {
    if (this.form.invalid || this.ocupado()) return;

    this.ocupado.set(true);
    this.erro.set('');
    try {
      const resposta = await firstValueFrom(this.http.post<{ accessToken: string }>(
        '/appcadapi/api/login', this.form.getRawValue()
      ));
      this.token = resposta.accessToken;
      await this.carregar(0);
    } catch {
      this.erro.set('Não foi possível entrar. Confira o usuário e a senha.');
    } finally {
      this.form.controls.password.reset();
      this.ocupado.set(false);
    }
  }

  async carregar(pagina: number): Promise<void> {
    if (pagina < 0 || !this.token) return;

    this.ocupado.set(true);
    this.erro.set('');
    this.fecharArquivo();
    try {
      const resultado = await firstValueFrom(this.http.get<Pagina>(this.api, {
        ...this.autorizacao(), params: { pagina }
      }));
      this.resultado.set(resultado);
      this.pagina.set(pagina);
    } catch (ex) {
      this.tratarErro(ex, 'Não foi possível carregar a lista de inscrições.');
      if (!this.resultado()) this.token = '';
    } finally {
      this.ocupado.set(false);
    }
  }

  async verComprovante(inscricao: Inscricao): Promise<void> {
    if (this.ocupado()) return;

    this.ocupado.set(true);
    this.erro.set('');
    this.fecharArquivo();
    try {
      const blob = await firstValueFrom(this.http.get(
        this.api + '/' + inscricao.id + '/comprovante',
        { ...this.autorizacao(), responseType: 'blob' }
      ));
      const extensao = new Map([
        ['application/pdf', 'pdf'], ['image/jpeg', 'jpg'], ['image/png', 'png']
      ]).get(blob.type);
      if (!extensao || !this.token) throw new Error();
      this.arquivo.set({
        url: URL.createObjectURL(blob),
        nome: 'comprovante-' + inscricao.id + '.' + extensao
      });
    } catch (ex) {
      this.tratarErro(ex, 'Não foi possível carregar o comprovante.');
    } finally {
      this.ocupado.set(false);
    }
  }

  sair(): void {
    this.token = '';
    this.resultado.set(null);
    this.pagina.set(0);
    this.form.reset();
    this.erro.set('');
    this.fecharArquivo();
  }

  fecharArquivo(): void {
    const arquivo = this.arquivo();
    if (arquivo) URL.revokeObjectURL(arquivo.url);
    this.arquivo.set(null);
  }

  ngOnDestroy(): void {
    this.sair();
  }

  private autorizacao() {
    return { headers: { Authorization: 'Bearer ' + this.token } };
  }

  private tratarErro(ex: unknown, mensagem: string): void {
    if (ex instanceof HttpErrorResponse && (ex.status === 401 || ex.status === 403)) {
      this.sair();
      this.erro.set(ex.status === 403
        ? 'Este usuário não tem acesso às inscrições do Ryu Kai.'
        : 'Sessão encerrada. Entre novamente.');
      return;
    }
    this.erro.set(mensagem);
  }
}
