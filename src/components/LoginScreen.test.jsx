import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import LoginScreen from './LoginScreen';

describe('LoginScreen', () => {
    it('entra com e-mail e senha', async () => {
        const login = vi.fn().mockResolvedValue({ error: null });
        render(<LoginScreen login={login} loginWithMagicLink={vi.fn()} />);
        fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'a@b.com' } });
        fireEvent.change(screen.getByLabelText('Senha'), { target: { value: '123456' } });
        fireEvent.click(screen.getByRole('button', { name: /^Entrar$/ }));
        await waitFor(() => expect(login).toHaveBeenCalledWith('a@b.com', '123456'));
    });

    it('mostra erro com credenciais inválidas', async () => {
        const login = vi.fn().mockResolvedValue({ error: { message: 'x' } });
        render(<LoginScreen login={login} loginWithMagicLink={vi.fn()} />);
        fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'a@b.com' } });
        fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'errada' } });
        fireEvent.click(screen.getByRole('button', { name: /^Entrar$/ }));
        expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.');
    });

    it('envia link por e-mail e confirma', async () => {
        const magic = vi.fn().mockResolvedValue({ error: null });
        render(<LoginScreen login={vi.fn()} loginWithMagicLink={magic} />);
        fireEvent.click(screen.getByRole('tab', { name: 'Link por e-mail' }));
        // espera a animação de saída do formulário de senha
        await waitFor(() => expect(screen.queryByLabelText('Senha')).toBeNull());
        fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'a@b.com' } });
        fireEvent.click(screen.getByRole('button', { name: /Enviar link/ }));
        await waitFor(() => expect(magic).toHaveBeenCalledWith('a@b.com'));
        expect(await screen.findByText('Confira seu e-mail')).toBeInTheDocument();
    });
});
