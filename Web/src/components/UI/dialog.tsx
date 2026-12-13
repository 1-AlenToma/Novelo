import * as React from 'react';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Slide from '@mui/material/Slide';

const Transition = React.forwardRef(function Transition(props, ref) {
  const Sl = Slide as any;



  return (
    <Sl direction="down" ref={ref} {...props} />
  )
});

interface Action {
  text: string;
  disabled?: boolean;
  action: () => void
}

export default ({ onClose, title, note, children, actions, visible }: { visible: boolean, onClose?: () => void, title?: string, note?: string, actions?: Action[], children: JSX.Element | JSX.Element[] | string }) => {
  return (
    <div>
      <Dialog
        open={visible}
        TransitionComponent={Transition as any}
        keepMounted
        onClose={onClose}
        aria-describedby="alert-dialog-slide-description"
      >
        <DialogTitle>{title}

          {
            note ? (<p className='note'>{note}</p>) : null
          }
        </DialogTitle>
        <DialogContent>
            {children}
        </DialogContent>
        <DialogActions>
          {
            actions?.map((x, i) => (
              <Button disabled={x.disabled} key={i + x.text} onClick={x.action}>{x.text}</Button>
            ))
          }

        </DialogActions>
      </Dialog>
    </div>
  );
}
