import { Injectable, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Observable, of, switchMap } from 'rxjs';
import {
  Auth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  user
} from '@angular/fire/auth';

import {
  Firestore,
  doc,
  docData,
  setDoc,
  serverTimestamp
} from '@angular/fire/firestore';


export interface Usuario {
  nombre: string;
  email: string;
  rol: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private auth = inject(Auth);
  private firestore = inject(Firestore);

  
  usuario$ = user(this.auth);

  
  usuarioActual = toSignal(this.usuario$, { initialValue: null });

  
  perfil$: Observable<Usuario | null> = this.usuario$.pipe(
    switchMap(usuario =>
      usuario
        ? docData(doc(this.firestore, 'usuarios', usuario.uid)) as Observable<Usuario>
        : of(null)
    )
  );

  perfil = toSignal(this.perfil$, { initialValue: null });

  async registrar(nombre: string, email: string, password: string) {

    const usuario = await createUserWithEmailAndPassword(
      this.auth,
      email,
      password
    );

    await setDoc(
      doc(this.firestore, 'usuarios', usuario.user.uid),
      {
        nombre: nombre,
        email: email,
        rol: 'cliente',
        fechaCreacion: serverTimestamp()
      }
    );

    return usuario;
  }

  iniciarSesion(email: string, password: string) {
    return signInWithEmailAndPassword(
      this.auth,
      email,
      password
    );
  }

  cerrarSesion() {
    return signOut(this.auth);
  }
}